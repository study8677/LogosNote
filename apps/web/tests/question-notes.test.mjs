import assert from "node:assert/strict";
import test from "node:test";
import { notesForQuestion, simpleEmbedding } from "../src/lib/notes.ts";

function fixture(dimension) {
  return ["red", "green", "blue", "yellow", "purple", "orbit"].map(content => ({
    id: content, content, title: null, type: "text", createdAt: "2025-01-01T00:00:00Z",
    embedding: dimension === 64 ? simpleEmbedding(content) : Array(dimension).fill(1),
  }));
}

for (const dimension of [64, 768, 1536]) {
  test(`retrieves the sixth note with ${dimension}-dimensional embeddings`, () => {
    const notes = fixture(dimension);
    const results = notesForQuestion(notes, "orbit");
    assert.equal(results.length, 5);
    assert.equal(results[0], notes[5]);
  });
}

test("compatible stored vectors still determine ranking", () => {
  const notes = fixture(64);
  [notes[0].embedding, notes[5].embedding] = [notes[5].embedding, notes[0].embedding];
  assert.equal(notesForQuestion(notes, "orbit")[0], notes[0]);
});

test("mixed dimensions use local content for every note without changing storage", () => {
  const notes = fixture(64);
  notes[0].embedding = simpleEmbedding("orbit");
  notes[4].embedding = Array(768).fill(1);
  notes[5].embedding = Array(1536).fill(1);
  const original = structuredClone(notes);
  assert.equal(notesForQuestion(notes, "orbit")[0], notes[5]);
  assert.deepEqual(notes, original);
});

test("missing and malformed vectors can still be retrieved by content", () => {
  const notes = fixture(64);
  for (const embedding of [undefined, [], Array(64).fill(NaN)]) {
    notes[5].embedding = embedding;
    assert.equal(notesForQuestion(notes, "orbit")[0], notes[5]);
  }
});
