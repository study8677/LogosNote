import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";
import ts from "typescript";
import { nextSettingsDraft } from "../src/lib/settings-draft.ts";

// Mock settings only: no storage, provider requests or credentials.
function mockSettings(locale) {
  return {
    locale,
    aiProvider: "none",
    ollama: { url: "http://localhost:11434", model: "mock" },
    openai: { apiKey: "", model: "mock" },
  };
}

// Simulates the modal staying mounted: open, edit the draft, close
// without saving, then reopen. Both close controls (the header X and
// the Close button) only call onClose, so neither saves.
function closeWithoutSavingAndReopen(saved, editedDraft) {
  let draft = nextSettingsDraft(false, true, saved, editedDraft);
  draft = editedDraft;
  draft = nextSettingsDraft(true, false, saved, draft);
  return nextSettingsDraft(false, true, saved, draft);
}

for (const closeControl of ["header X", "Close button"]) {
  test(`discarded locale switch is gone on reopen (${closeControl})`, () => {
    const savedZh = mockSettings("zh");
    assert.equal(
      closeWithoutSavingAndReopen(savedZh, mockSettings("en")).locale,
      "zh",
    );
    const savedEn = mockSettings("en");
    assert.equal(
      closeWithoutSavingAndReopen(savedEn, mockSettings("zh")).locale,
      "en",
    );
  });
}

test("a saved locale remains selected on reopening", () => {
  const saved = mockSettings("en");
  assert.equal(closeWithoutSavingAndReopen(saved, saved).locale, "en");
});

test("closing without edits leaves the draft unchanged", () => {
  const saved = mockSettings("zh");
  assert.equal(closeWithoutSavingAndReopen(saved, saved), saved);
});

test("edits while open are not clobbered", () => {
  const saved = mockSettings("zh");
  const draft = mockSettings("en");
  assert.equal(nextSettingsDraft(true, true, saved, draft), draft);
});

// Component interaction tests. The modal is TSX with an "@/..." import,
// which node --test cannot load directly, so transpile it with the
// typescript devDependency already in apps/web and point its imports at
// the installed react and the real settings-draft helper. Everything
// else (jsdom, react-dom/client, act) is the real thing, and the
// settings/translations passed in are mocks.
const mockTranslations = {
  settingsTitle: "Settings",
  language: "Language",
  languageDesc: "",
  aiProvider: "AI provider",
  aiProviderDesc: "",
  ollamaUrl: "Ollama URL",
  ollamaModel: "Ollama model",
  openaiKey: "OpenAI key",
  openaiModel: "OpenAI model",
  testConnection: "Test connection",
  connectionSuccess: "Connected",
  connectionFailed: "Failed",
  close: "Close",
};

async function loadSettingsModal() {
  const source = await readFile(
    new URL("../src/components/SettingsModal.tsx", import.meta.url),
    "utf8",
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
    fileName: "SettingsModal.tsx",
  });
  const code = outputText
    .replaceAll('"react/jsx-runtime"', JSON.stringify(import.meta.resolve("react/jsx-runtime")))
    .replaceAll('"react"', JSON.stringify(import.meta.resolve("react")))
    .replaceAll(
      '"@/lib/settings-draft"',
      JSON.stringify(new URL("../src/lib/settings-draft.ts", import.meta.url).href),
    );
  assert.ok(!code.includes("@/"), "unrewritten @/ import left in transpiled modal");
  const mod = await import(
    `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
  );
  return mod.default;
}

async function renderModal(SettingsModal, props) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost/",
  });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  Object.defineProperty(globalThis, "navigator", {
    value: dom.window.navigator,
    configurable: true,
  });
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.Node = dom.window.Node;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;

  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  const render = (nextProps) =>
    React.act(() => {
      root.render(React.createElement(SettingsModal, nextProps));
    });
  const button = (label) => {
    const found = [...container.querySelectorAll("button")].find(
      (el) => el.textContent.trim() === label,
    );
    assert.ok(found, `button ${JSON.stringify(label)} not found`);
    return found;
  };
  const click = (label) =>
    React.act(() => {
      button(label).dispatchEvent(
        new dom.window.MouseEvent("click", { bubbles: true }),
      );
    });
  const cleanup = () => {
    React.act(() => root.unmount());
    dom.window.close();
  };

  render(props);
  return { render, button, click, cleanup };
}

for (const closeLabel of ["✕", "Close"]) {
  test(`closing via ${closeLabel} saves nothing and reopening resets the draft`, async () => {
    const SettingsModal = await loadSettingsModal();
    const saved = mockSettings("zh");
    const saves = [];
    let closes = 0;
    const props = (isOpen) => ({
      isOpen,
      onClose: () => {
        closes += 1;
      },
      settings: saved,
      onSave: (settings) => saves.push(settings),
      t: mockTranslations,
    });

    const modal = await renderModal(SettingsModal, props(true));
    try {
      // Switch locale in the draft, then close without saving.
      modal.click("English");
      modal.click(closeLabel);
      assert.equal(closes, 1);
      assert.deepEqual(saves, []);

      // The parent keeps the modal mounted while closed, then reopens it.
      modal.render(props(false));
      modal.render(props(true));

      // The discarded switch is gone: the saved locale is selected again.
      assert.ok(modal.button("简体中文").className.includes("bg-foreground"));
      assert.ok(!modal.button("English").className.includes("bg-foreground"));
      assert.deepEqual(saves, []);

      // An explicit save still saves exactly once, with the new locale.
      modal.click("English");
      modal.click("Save");
      assert.equal(saves.length, 1);
      assert.equal(saves[0].locale, "en");
      assert.equal(closes, 2);
    } finally {
      modal.cleanup();
    }
  });
}
