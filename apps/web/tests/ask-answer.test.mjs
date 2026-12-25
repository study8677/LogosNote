import assert from "node:assert/strict";
import test from "node:test";
import { answerQuestion, visibleAnswer } from "../src/lib/ask-answer.ts";

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

test("a delayed answer is not displayed under a changed question", async () => {
  const pending = deferred();
  let question = "What is A?";
  const completion = answerQuestion(question, (submittedQuestion) => {
    assert.equal(submittedQuestion, "What is A?");
    return pending.promise;
  });
  question = "What is B?";
  pending.resolve("Answer to A");
  const result = await completion;
  assert.equal(visibleAnswer(result, question), "");
  assert.equal(visibleAnswer(result, "What is A?"), "Answer to A");
});

test("editing after completion hides the answer to the previous question", async () => {
  let question = "What is A?";
  const result = await answerQuestion(question, async () => "Answer to A");
  assert.equal(visibleAnswer(result, question), "Answer to A");
  question = "What is B?";
  assert.equal(visibleAnswer(result, question), "");
});

test("an unchanged question displays its own answer", async () => {
  const question = "What is A?";
  assert.equal(visibleAnswer(null, question), "");
  const result = await answerQuestion(question, async (submitted) => `Answer to ${submitted}`);
  assert.equal(visibleAnswer(result, question), "Answer to What is A?");
});
