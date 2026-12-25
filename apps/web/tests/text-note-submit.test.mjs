import assert from "node:assert/strict";
import test from "node:test";
import { submitTextDraft } from "../src/lib/draft.ts";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

// Simulate the editor in page.tsx: typing bumps the revision, and the
// submit helper may only clear the editor through the clear callback.
function startEditor(initial) {
  let editor = initial;
  let revision = 0;
  return {
    edit(value) {
      revision++;
      editor = value;
    },
    current: () => editor,
    getRevision: () => revision,
    clear: () => {
      editor = "";
    },
  };
}

test("a deferred rejection keeps a newer edit, and retrying saves that edit", async () => {
  const state = startEditor("Draft A");
  const attempts = [];
  const saved = [];
  const pending = deferred();
  let failFirst = true;
  const createNote = async (content) => {
    attempts.push(content);
    if (failFirst) {
      failFirst = false;
      await pending.promise;
    }
    saved.push(content);
  };

  const completion = submitTextDraft(
    state.current(),
    state.getRevision,
    createNote,
    state.clear,
  );
  state.edit("Draft B");
  pending.reject(new Error("storage write failed"));

  const failed = await completion;
  assert.equal(failed.ok, false);
  assert.match(String(failed.error), /storage write failed/);
  assert.equal(state.current(), "Draft B");
  assert.deepEqual(saved, []);

  const retried = await submitTextDraft(
    state.current(),
    state.getRevision,
    createNote,
    state.clear,
  );
  assert.deepEqual(retried, { ok: true });
  assert.deepEqual(attempts, ["Draft A", "Draft B"]);
  assert.deepEqual(saved, ["Draft B"]);
  assert.equal(state.current(), "");
});

test("an unchanged draft survives a failed save and its retry saves exactly once", async () => {
  const state = startEditor("my draft");
  const attempts = [];
  const saved = [];
  const createNote = async (content) => {
    attempts.push(content);
    if (attempts.length === 1) throw new Error("storage write failed");
    saved.push(content);
  };

  const failed = await submitTextDraft(
    state.current(),
    state.getRevision,
    createNote,
    state.clear,
  );
  assert.equal(failed.ok, false);
  assert.equal(state.current(), "my draft");
  assert.deepEqual(saved, []);

  const retried = await submitTextDraft(
    state.current(),
    state.getRevision,
    createNote,
    state.clear,
  );
  assert.deepEqual(retried, { ok: true });
  assert.deepEqual(saved, ["my draft"]);
  assert.equal(attempts.length, 2);
  assert.equal(state.current(), "");
});

test("a successful save does not clear a newer edit typed while saving", async () => {
  const state = startEditor("Draft A");
  const saved = [];
  const pending = deferred();
  const completion = submitTextDraft(
    state.current(),
    state.getRevision,
    async (content) => {
      await pending.promise;
      saved.push(content);
    },
    state.clear,
  );

  state.edit("Draft B");
  pending.resolve();

  assert.deepEqual(await completion, { ok: true });
  assert.deepEqual(saved, ["Draft A"]);
  assert.equal(state.current(), "Draft B");
});
