import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { defaultSettings, loadSettings, saveSettings } from "../src/lib/settings.ts";

const settingsKey = "logosnote_settings";
let storage;
let documentElement;

beforeEach(() => {
  storage = new Map();
  documentElement = { lang: "zh-CN" };
  globalThis.window = {};
  globalThis.document = { documentElement };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  });
});

afterEach(() => {
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.localStorage;
});

test("loading saved English synchronizes the document language", () => {
  storage.set(settingsKey, JSON.stringify({ locale: "en" }));
  assert.equal(loadSettings().locale, "en");
  assert.equal(documentElement.lang, "en");
});

test("loading saved Chinese synchronizes the document language", () => {
  documentElement.lang = "en";
  storage.set(settingsKey, JSON.stringify({ locale: "zh" }));
  assert.equal(loadSettings().locale, "zh");
  assert.equal(documentElement.lang, "zh-CN");
});

test("saving either language updates the document and persists the settings", () => {
  const english = { ...defaultSettings, locale: "en", aiProvider: "none" };
  saveSettings(english);
  assert.equal(documentElement.lang, "en");
  assert.deepEqual(JSON.parse(storage.get(settingsKey)), english);

  const chinese = { ...english, locale: "zh" };
  saveSettings(chinese);
  assert.equal(documentElement.lang, "zh-CN");
  assert.deepEqual(JSON.parse(storage.get(settingsKey)), chinese);
});

test("missing or malformed saved settings retain the Chinese default", () => {
  documentElement.lang = "en";
  assert.equal(loadSettings().locale, "zh");
  assert.equal(documentElement.lang, "zh-CN");

  documentElement.lang = "en";
  storage.set(settingsKey, "{invalid");
  assert.equal(loadSettings().locale, "zh");
  assert.equal(documentElement.lang, "zh-CN");
});

test("server-side loading uses defaults without touching a document", () => {
  delete globalThis.window;
  delete globalThis.document;
  assert.deepEqual(loadSettings(), defaultSettings);
});
