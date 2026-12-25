import assert from "node:assert/strict";
import test from "node:test";
import { clusterNotes, simpleEmbedding } from "../src/lib/notes.ts";

function vector(dimension, axis) {
  const result = new Array(dimension).fill(0);
  // The distinguishing coordinates are above 64 for larger embeddings.
  result[dimension - 2 + axis] = 1;
  return result;
}

function note(id, embedding, content = id) {
  return { id, title: null, content, type: "text", createdAt: "2026-01-01T00:00:00.000Z", embedding };
}

function fixture(dimension, prefix = "") {
  return [note(prefix + "A1", vector(dimension, 0)), note(prefix + "A2", vector(dimension, 0)),
    note(prefix + "B1", vector(dimension, 1)), note(prefix + "B2", vector(dimension, 1))];
}

function groups(clusters) {
  return clusters.map(cluster => [...cluster.noteIds].sort()).sort((a, b) => a[0].localeCompare(b[0]));
}

function assertEachNoteOnce(notes, clusters) {
  assert.deepEqual(clusters.flatMap(cluster => cluster.noteIds).sort(), notes.map(n => n.id).sort());
  assert.equal(new Set(clusters.map(cluster => cluster.id)).size, clusters.length);
}

function fixedCenters(t) {
  let i = 0;
  t.mock.method(Math, "random", () => [0, 0.5, 0.25, 0.75, 0.125, 0.375, 0.625, 0.875][i++ % 8]);
}

for (const dimension of [64, 128, 768, 1536]) {
  test(`preserves two orthogonal clusters at ${dimension} dimensions`, t => {
    fixedCenters(t);
    const notes = fixture(dimension);
    const clusters = clusterNotes(notes, 2);
    assert.deepEqual(groups(clusters), [["A1", "A2"], ["B1", "B2"]]);
    assertEachNoteOnce(notes, clusters);
  });
}

test("keeps incompatible dimensions separate and preserves every note", t => {
  fixedCenters(t);
  const notes = [...fixture(64, "short-"), ...fixture(768, "long-")];
  const clusters = clusterNotes(notes, 4);
  assert.deepEqual(groups(clusters), [
    ["long-A1", "long-A2"], ["long-B1", "long-B2"],
    ["short-A1", "short-A2"], ["short-B1", "short-B2"],
  ]);
  assertEachNoteOnce(notes, clusters);
});

test("missing or malformed vectors use the existing 64-dimensional fallback", t => {
  fixedCenters(t);
  assert.equal(simpleEmbedding("fallback").length, 64);
  const notes = [
    note("missing", undefined, "alpha"),
    note("empty", [], "alpha"),
    note("nonfinite", [NaN, Infinity], "alpha"),
    note("stored", simpleEmbedding("alpha"), "alpha"),
    note("short", vector(128, 0)),
    note("long", vector(1536, 1)),
  ];
  const clusters = clusterNotes(notes, 3);
  assertEachNoteOnce(notes, clusters);
  assert.deepEqual(groups(clusters), [
    ["empty", "missing", "nonfinite", "stored"], ["long"], ["short"],
  ]);
});


test("keeps dimension boundaries even if requested k is smaller than dimension count", t => {
  fixedCenters(t);
  const notes = [note("a", vector(64, 0)), note("b", vector(128, 0)), note("c", vector(768, 0))];
  const clusters = clusterNotes(notes, 1);
  assert.deepEqual(groups(clusters), [["a"], ["b"], ["c"]]);
  assertEachNoteOnce(notes, clusters);
});

test("shares the requested cluster budget across compatible groups", t => {
  fixedCenters(t);
  const notes = [...fixture(64, "short-"), ...fixture(768, "long-")];
  const clusters = clusterNotes(notes, 3);
  assert.deepEqual(groups(clusters), [
    ["long-A1", "long-A2", "long-B1", "long-B2"],
    ["short-A1", "short-A2"], ["short-B1", "short-B2"],
  ]);
  assertEachNoteOnce(notes, clusters);
});
