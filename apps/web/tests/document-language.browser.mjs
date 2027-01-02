import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";

const webRoot = fileURLToPath(new URL("../", import.meta.url));
const settingsKey = "logosnote_settings";
const origin = "http://logosnote.test";
let browser;
let script;

before(async () => {
  // Bundle the real page, modal and settings modules. No Next server, remote
  // fonts, service worker, provider credentials or inference backend is needed.
  const result = await build({
    absWorkingDir: webRoot,
    stdin: {
      contents: `
        import React from "react";
        import { createRoot } from "react-dom/client";
        import Home from "./src/app/page.tsx";
        createRoot(document.getElementById("root")).render(<Home />);
      `,
      resolveDir: webRoot,
      loader: "tsx",
    },
    tsconfig: "tsconfig.json",
    bundle: true,
    write: false,
    platform: "browser",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"development"' },
  });
  script = result.outputFiles[0].text;
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  });
});

after(async () => { await browser?.close(); });

const languages = {
  en: { lang: "en", title: "Settings", close: "Close", button: "English" },
  zh: { lang: "zh-CN", title: "设置", close: "关闭", button: "简体中文" },
};

for (const initial of ["zh", "en"]) {
  test(`real settings UI preserves unsaved language and saves both directions (${initial} first)`, async () => {
    const context = await browser.newContext({ serviceWorkers: "block" });
    try {
      const unexpected = [];
      const errors = [];
      await context.route("**/*", async (route) => {
        const url = route.request().url();
        if (url === origin + "/") {
          await route.fulfill({
            contentType: "text/html",
            body: '<!doctype html><html lang="zh-CN"><body><div id="root"></div><script src="/app.js"></script></body></html>',
          });
        } else if (url === origin + "/app.js") {
          await route.fulfill({ contentType: "application/javascript", body: script });
        } else {
          unexpected.push(url);
          await route.abort();
        }
      });
      await context.addInitScript(({ key, locale }) => {
        if (localStorage.getItem(key) === null) {
          localStorage.setItem(key, JSON.stringify({ locale, aiProvider: "none" }));
        }
      }, { key: settingsKey, locale: initial });

      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(origin + "/");

      const current = () => page.evaluate((key) => ({
        lang: document.documentElement.lang,
        stored: localStorage.getItem(key),
      }), settingsKey);

      async function expectLocale(locale) {
        await page.getByTitle(languages[locale].title, { exact: true }).waitFor();
        const state = await current();
        assert.equal(state.lang, languages[locale].lang);
        assert.equal(JSON.parse(state.stored).locale, locale);
        assert.equal(JSON.parse(state.stored).aiProvider, "none");
        return state;
      }

      async function openSettings(locale) {
        await page.getByTitle(languages[locale].title, { exact: true }).click();
        const heading = page.getByRole("heading", { name: languages[locale].title, exact: true });
        await heading.waitFor();
        return heading.locator("xpath=../..");
      }

      async function select(modal, locale) {
        const button = modal.getByRole("button", { name: languages[locale].button, exact: true });
        await button.click();
        assert.match(await button.getAttribute("class"), /\bbg-foreground\b/);
      }

      async function close(modal, label) {
        await modal.getByRole("button", { name: label, exact: true }).click();
        await modal.waitFor({ state: "hidden" });
      }

      const other = initial === "zh" ? "en" : "zh";
      const original = await expectLocale(initial);

      // Both dismissal controls must leave the live root and exact stored bytes
      // unchanged, even though the real language button updated the draft.
      for (const label of [languages[initial].close, "✕"]) {
        const modal = await openSettings(initial);
        await select(modal, other);
        assert.deepEqual(await current(), original);
        await close(modal, label);
        assert.deepEqual(await current(), original);
        await expectLocale(initial);
      }

      // Save immediately changes the document and persisted locale.
      const modal = await openSettings(initial);
      await select(modal, other);
      await close(modal, other === "en" ? "Save" : "保存");
      await expectLocale(other);

      await page.reload();
      const saved = await expectLocale(other);
      const reverse = await openSettings(other);
      await select(reverse, initial);
      assert.deepEqual(await current(), saved);
      await close(reverse, initial === "en" ? "Save" : "保存");
      await expectLocale(initial);

      await page.reload();
      await expectLocale(initial);
      assert.deepEqual(unexpected, [], "no external or provider requests");
      assert.deepEqual(errors, [], "no uncaught browser errors");
    } finally {
      await context.close();
    }
  });
}
