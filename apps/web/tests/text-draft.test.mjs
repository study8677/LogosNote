import assert from "node:assert/strict";
import test from "node:test";
import { saveTextDraft } from "../src/lib/draft.ts";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function startSave() {
  let draft = "Draft A";
  let revision = 0;
  const saved = [];
  const pending = deferred();
  const completion = saveTextDraft(
    draft,
    () => revision,
    async (submitted) => {
      saved.push(submitted);
      await pending.promise;
    },
    () => { draft = ""; },
  );
  return {
    saved,
    pending,
    completion,
    edit(value) {
      revision++;
      draft = value;
    },
    current: () => draft,
  };
}

test("a newer draft survives an earlier save's completion", async () => {
  const state = startSave();
  state.edit("Draft B");
  state.pending.resolve();
  await state.completion;
  assert.deepEqual(state.saved, ["Draft A"]);
  assert.equal(state.current(), "Draft B");
});

test("an unchanged draft clears after its successful save", async () => {
  const state = startSave();
  assert.equal(state.current(), "Draft A");
  state.pending.resolve();
  await state.completion;
  assert.deepEqual(state.saved, ["Draft A"]);
  assert.equal(state.current(), "");
});

test("a draft edited back to the submitted text is a new draft", async () => {
  const state = startSave();
  state.edit("Draft B");
  state.edit("Draft A");
  state.pending.resolve();
  await state.completion;
  assert.equal(state.current(), "Draft A");
});

test("a failed save does not clear a draft", async () => {
  const state = startSave();
  state.pending.reject(new Error("save failed"));
  await assert.rejects(state.completion, /save failed/);
  assert.equal(state.current(), "Draft A");
});
