import assert from "node:assert/strict";
import test from "node:test";
import { createAIStatusCoordinator } from "../src/lib/ai-status.ts";

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

test("ignores stale online response after switching to disabled/offline settings", async () => {
  const first = deferred();
  const second = deferred();
  const queue = [first, second];
  const statuses = [];
  const coordinator = createAIStatusCoordinator(() => queue.shift().promise, (s) => statuses.push(s));

  const p1 = coordinator.refresh({ aiProvider: "ollama" });
  const p2 = coordinator.refresh({ aiProvider: "none" });

  second.resolve(false);
  await p2;
  first.resolve(true);
  await p1;

  assert.deepEqual(statuses, ["offline"]);
});

test("ignores stale offline response after switching to enabled/online settings", async () => {
  const first = deferred();
  const second = deferred();
  const queue = [first, second];
  const statuses = [];
  const coordinator = createAIStatusCoordinator(() => queue.shift().promise, (s) => statuses.push(s));

  const p1 = coordinator.refresh({ aiProvider: "none" });
  const p2 = coordinator.refresh({ aiProvider: "ollama" });

  second.resolve(true);
  await p2;
  first.resolve(false);
  await p1;

  assert.deepEqual(statuses, ["online"]);
});

test("preserves ordinary single-check online and offline outcomes", async () => {
  const statuses = [];
  const coordinator = createAIStatusCoordinator(async (s) => s.ok, (s) => statuses.push(s));

  await coordinator.refresh({ ok: true });
  await coordinator.refresh({ ok: false });

  assert.deepEqual(statuses, ["online", "offline"]);
});

test("ignores in-flight response after invalidate() cleanup", async () => {
  const pending = deferred();
  const statuses = [];
  const coordinator = createAIStatusCoordinator(() => pending.promise, (s) => statuses.push(s));

  const p = coordinator.refresh({ aiProvider: "ollama" });
  coordinator.invalidate();
  pending.resolve(true);
  await p;

  assert.deepEqual(statuses, []);
});
