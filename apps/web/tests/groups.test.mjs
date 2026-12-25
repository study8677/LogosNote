import assert from "node:assert/strict";
import test from "node:test";
import { groupsForNotes, loadClusters, loadNotes, saveClusters, saveNotes } from "../src/lib/notes.ts";

const notes = ["A", "B", "C"].map(id => ({
  id, content: id, title: id, type: "text", embedding: [1, 0],
  createdAt: "2025-01-01T00:00:00Z",
}));

for (const remaining of [2, 1, 0]) {
  test(`groups survive the 3 → ${remaining} → 3 transition without stale IDs`, t => {
    const data = new Map();
    const storage = {
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
    };
    for (const [key, value] of Object.entries({ window: {}, localStorage: storage })) {
      const original = Object.getOwnPropertyDescriptor(globalThis, key);
      Object.defineProperty(globalThis, key, { configurable: true, value });
      t.after(() => {
        if (original) Object.defineProperty(globalThis, key, original);
        else delete globalThis[key];
      });
    }

    function update(current, expectedIds) {
      saveNotes(current);
      const groups = groupsForNotes(current);
      assert.deepEqual(groups.flatMap(group => group.noteIds), expectedIds);
      saveClusters(groups);
      assert.deepEqual(loadClusters(), groups);
      assert.deepEqual(groupsForNotes(loadNotes()), groups);
    }

    update(notes, ["A", "B", "C"]);
    update(notes.slice(0, remaining), []);
    update([...notes.slice(0, 2), { ...notes[2], id: "D" }], ["A", "B", "D"]);
  });
}
