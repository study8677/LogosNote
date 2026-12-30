import assert from "node:assert/strict";
import test from "node:test";
import { searchCurrentNotes } from "../src/lib/search.ts";

function highlights(query, content) {
  const note = { id: "a", title: query, content, createdAt: "2026-01-01", type: "text" };
  return searchCurrentNotes(query, [note])[0].highlights;
}

test("a late English match keeps its original case and surrounding text", () => {
  const text = "Earlier notes ".repeat(12) + "review the Budget tomorrow " + "more details ".repeat(10);
  const [snippet] = highlights("budget", text);
  assert.ok(snippet.includes("review the Budget tomorrow"));
  assert.ok(text.includes(snippet));
  assert.ok(snippet.length <= 100);
});

test("a match near the end of a long Chinese sentence keeps the preceding context", () => {
  const text = "这是之前的会议记录".repeat(18) + "下周讨论预算";
  assert.deepEqual(highlights("预算", text + "。"), [text.slice(-100)]);
});

test("a match crossing the original cutoff is shown in full", () => {
  const [snippet] = highlights("budget", "a ".repeat(49) + "Budget review");
  assert.ok(snippet.endsWith("Budget review"));
  assert.ok(snippet.length <= 100);
});

function assertBudgetSnippet(text) {
  const [snippet] = highlights("budget", text);
  assert.ok(snippet.isWellFormed());
  assert.ok(snippet.includes("Budget"));
  assert.ok(text.includes(snippet));
  assert.ok(snippet.length <= 100);
}

test("a shifted snippet never starts inside an emoji", () => {
  assertBudgetSnippet("a".repeat(60) + "🌱" + "b".repeat(45) + " Budget " + "c".repeat(150));
});

test("a shifted snippet never ends inside an emoji", () => {
  assertBudgetSnippet("a".repeat(107) + " Budget " + "c".repeat(45) + "🌱" + "d".repeat(50));
});

test("lowercase expansion before a match keeps the original text offsets", () => {
  assertBudgetSnippet("İ".repeat(150) + " Budget tomorrow " + "z".repeat(300));
});

test("short matches stay trimmed and only the first two matching sentences are shown", () => {
  const text = "  Budget review  \nOther notes\nNext budget!\nFinal budget";
  assert.deepEqual(highlights("budget", text), ["Budget review", "Next budget!"]);
});
