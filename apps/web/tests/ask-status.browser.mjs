// Offline browser regression. After npm ci, install Playwright and esbuild if
// they are not available (npm install --no-save --package-lock=false playwright esbuild),
// install Chromium with `npx playwright install chromium`, and run:
// node --test apps/web/tests/ask-status.browser.mjs
// Set CHROMIUM_PATH to use an existing Chromium installation.
// To test a production static export, first run npm run build -w web, then
// set LOGOSNOTE_TEST_EXPORT=1. The test serves built assets from disk.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { build } = require("esbuild");
const web = fileURLToPath(new URL("../", import.meta.url));
const exportDir = process.env.LOGOSNOTE_TEST_EXPORT ? resolve(web, "out") : null;
const bundle = exportDir ? null : await build({
  absWorkingDir: web,
  stdin: {
    contents: `import React from 'react'; import { createRoot } from 'react-dom/client'; import Home from './src/app/page'; createRoot(document.getElementById('root')).render(<Home />);`,
    resolveDir: web,
    loader: "tsx",
  },
  bundle: true,
  write: false,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  tsconfig: "tsconfig.json",
});
const js = bundle?.outputFiles[0].text;

for (const [locale, tab, ask, processing, available] of [
  ["en", "💬 Ask", "Ask", "Processing your question.", "Your answer is ready."],
  ["zh", "💬 问答", "提问", "正在处理你的问题。", "回答已准备好。"],
]) {
  test(`${locale}: persistent Ask status announces only current request and preserves focus`, async (t) => {
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ["--no-sandbox"],
    });
    t.after(() => browser.close());
    const page = await browser.newPage({ serviceWorkers: "block" });
    const pending = [];
    let providerRequests = 0;
    await page.addInitScript((locale) => {
      localStorage.setItem("logosnote_settings", JSON.stringify({
        locale, aiProvider: "ollama", ollama: { url: "http://logosnote.test/provider", model: "mock" },
      }));
      localStorage.setItem("logosnote_notes", JSON.stringify([{
        id: "note", title: "private note title", content: "private note contents", type: "text",
        createdAt: "2026-01-01T00:00:00Z", embedding: [1, 0],
      }]));
    }, locale);
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== "http://logosnote.test") return route.abort();
      if (url.pathname === "/provider/api/tags") return route.fulfill({ json: {} });
      if (url.pathname === "/provider/api/generate") {
        providerRequests++;
        pending.push((answer) => route.fulfill({ json: { response: answer } }));
        return;
      }
      if (exportDir) {
        const file = resolve(exportDir, url.pathname === "/" ? "index.html" : `.${url.pathname}`);
        if (!file.startsWith(exportDir + sep)) return route.abort();
        try {
          const contentType = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".txt": "text/plain" }[extname(file)];
          return route.fulfill({ body: await readFile(file), contentType });
        } catch {
          return route.fulfill({ status: 404, body: "Not found" });
        }
      }
      if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: '<!doctype html><div id="root"></div><script src="/app.js"></script>' });
      if (url.pathname === "/app.js") return route.fulfill({ contentType: "application/javascript", body: js });
      return route.abort();
    });
    await page.goto("http://logosnote.test/");
    await page.getByRole("button", { name: tab, exact: true }).click();
    const status = page.getByRole("status");
    const question = page.locator("textarea");
    const submit = page.getByRole("button", { name: ask, exact: true });
    await status.waitFor({ state: "attached", timeout: 3000 });
    const initial = await status.elementHandle();
    assert.equal(await status.getAttribute("aria-atomic"), "true");
    assert.equal(await status.getAttribute("lang"), locale === "zh" ? "zh-CN" : "en");
    assert.equal(await status.evaluate((node) => node.classList.contains("sr-only")), true);
    if (exportDir) {
      assert.equal(await status.evaluate((node) => getComputedStyle(node).position), "absolute");
      assert.equal(await status.evaluate((node) => node.getBoundingClientRect().width), 1);
    }
    console.log(`${locale}: Chromium ${browser.version()}`);
    assert.equal(await status.textContent(), "");
    await question.fill("   ");
    assert.equal(await submit.isDisabled(), true);
    assert.equal(await status.textContent(), "");
    assert.equal(providerRequests, 0);

    for (const [index, answer] of ["first private answer", "second private answer"].entries()) {
      await question.fill(`question ${index + 1}`);
      await submit.click();
      await question.focus();
      await page.waitForFunction((message) => document.querySelector('[role="status"]')?.textContent === message, processing);
      assert.equal(await status.textContent(), processing);
      console.log(`${locale} request ${index + 1}: status=${await status.textContent()}`);
      assert.equal(await initial.evaluate((node) => node === document.querySelector('[role="status"]')), true);
      assert.equal(await page.getByText("first private answer", { exact: true }).count(), 0);
      // The response stays pending until the test releases this mock route.
      for (let attempt = 0; pending.length === 0 && attempt < 100; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      assert.equal(pending.length, 1);
      await pending.shift()(answer);
      await page.waitForFunction((message) => document.querySelector('[role="status"]')?.textContent === message, available);
      assert.equal(await status.textContent(), available);
      console.log(`${locale} request ${index + 1}: status=${await status.textContent()}`);
      assert.equal(await initial.evaluate((node) => node === document.querySelector('[role="status"]')), true);
      assert.equal(await question.evaluate((node) => node === document.activeElement), true);
      assert.equal(await page.getByText(answer, { exact: true }).count(), 1);
      assert.equal(await status.getByText(answer, { exact: true }).count(), 0);
      assert.equal(await status.getByText("private note contents", { exact: true }).count(), 0);
    }
    assert.equal(providerRequests, 2);
  });
}
