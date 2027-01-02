import assert from "node:assert/strict";
import test from "node:test";
import { NOTES_KEY, subscribeToNotes } from "../src/lib/notes.ts";
import { searchCurrentNotes } from "../src/lib/search.ts";

test("other tabs refresh notes and search without writes or leaked listeners", t => {
  const data = new Map();
  let writes = 0;
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => { writes++; data.set(key, value); },
  };
  const win = new EventTarget();
  win.localStorage = storage;
  for (const [key, value] of Object.entries({ window: win, localStorage: storage })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
  const emit = (key, area = storage) => {
    const event = new Event("storage");
    Object.defineProperties(event, { key: { value: key }, storageArea: { value: area } });
    win.dispatchEvent(event);
  };
  let current = [], updates = 0;
  const unsubscribe = subscribeToNotes(notes => { current = notes; updates++; });
  const note = { id: "a", title: null, content: "budget", createdAt: "2026-01-01", type: "text" };
  data.set(NOTES_KEY, JSON.stringify([note]));
  emit(NOTES_KEY);
  assert.deepEqual(searchCurrentNotes("budget", current).map(r => r.note.id), ["a"]);
  data.set(NOTES_KEY, "[]");
  emit(NOTES_KEY);
  assert.deepEqual(searchCurrentNotes("budget", current), []);
  data.clear();
  emit(null);
  assert.deepEqual(current, []);
  emit("other");
  emit(NOTES_KEY, {});
  assert.equal(updates, 3);
  unsubscribe();
  emit(NOTES_KEY);
  assert.equal(updates, 3);
  assert.equal(writes, 0);
});
