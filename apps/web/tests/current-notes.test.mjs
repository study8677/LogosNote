import assert from "node:assert/strict";
import test from "node:test";
import { hasSearchQuery, searchCurrentNotes } from "../src/lib/search.ts";

test("the same query follows additions, edits, deletions and restored notes", () => {
  const note = { id: "a", title: null, content: "budget", createdAt: "2026-01-01", type: "text" };
  const ids = notes => searchCurrentNotes("budget", notes).map(result => result.note.id);
  assert.deepEqual(ids([note]), ["a"]);
  assert.deepEqual(ids([]), []);
  assert.deepEqual(ids([{ ...note, content: "garden" }]), []);
  assert.deepEqual(ids([{ ...note, id: "b" }]), ["b"]);
  assert.deepEqual(ids([note]), ["a"]);
  assert.deepEqual(searchCurrentNotes("   ", [note]), []);
});

test("only a nonblank query can have no matching notes", () => {
  for (const query of ["", "   ", "\t", "\u3000", " \t\u3000 "]) {
    assert.equal(hasSearchQuery(query), false);
  }
  assert.equal(hasSearchQuery("  budget  "), true);
  assert.deepEqual(searchCurrentNotes("  budget  ", []), []);
});
