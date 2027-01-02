import assert from "node:assert/strict";
import test from "node:test";
import { createConnectionTester } from "../src/lib/connectionTest.ts";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function setup(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const states = [];
  const tester = createConnectionTester((status) => states.push(status));
  return { states, tester };
}

test("a single test shows its result for two seconds and then resets", async (t) => {
  const { states, tester } = setup(t);
  const response = deferred();
  const run = tester.run(() => response.promise);
  assert.deepEqual(states, ["testing"]);

  response.resolve("success");
  await run;
  assert.deepEqual(states, ["testing", "success"]);

  t.mock.timers.tick(1999);
  assert.deepEqual(states, ["testing", "success"]);
  t.mock.timers.tick(1);
  assert.deepEqual(states, ["testing", "success", "idle"]);
});

test("an older success cannot replace a newer failure", async (t) => {
  const { states, tester } = setup(t);
  const older = deferred();
  const newer = deferred();
  const olderRun = tester.run(() => older.promise);
  const newerRun = tester.run(() => newer.promise);

  newer.resolve("failed");
  await newerRun;
  older.resolve("success");
  await olderRun;
  assert.deepEqual(states, ["testing", "testing", "failed"]);
});

test("an older failure cannot replace a newer success", async (t) => {
  const { states, tester } = setup(t);
  const older = deferred();
  const newer = deferred();
  const olderRun = tester.run(() => older.promise);
  const newerRun = tester.run(() => newer.promise);

  newer.resolve("success");
  await newerRun;
  older.resolve("failed");
  await olderRun;
  assert.deepEqual(states, ["testing", "testing", "success"]);
});

test("an earlier reset timer cannot clear a newer active or final status", async (t) => {
  const { states, tester } = setup(t);
  const first = deferred();
  const firstRun = tester.run(() => first.promise);
  first.resolve("success");
  await firstRun;
  assert.deepEqual(states, ["testing", "success"]);

  t.mock.timers.tick(1000);
  const second = deferred();
  const secondRun = tester.run(() => second.promise);
  assert.deepEqual(states, ["testing", "success", "testing"]);

  t.mock.timers.tick(1000);
  assert.deepEqual(states, ["testing", "success", "testing"]);

  second.resolve("failed");
  await secondRun;
  assert.deepEqual(states, ["testing", "success", "testing", "failed"]);

  t.mock.timers.tick(1999);
  assert.deepEqual(states, ["testing", "success", "testing", "failed"]);
  t.mock.timers.tick(1);
  assert.deepEqual(states, ["testing", "success", "testing", "failed", "idle"]);
});

test("a rejected check reports failure and still resets", async (t) => {
  const { states, tester } = setup(t);
  const response = deferred();
  const run = tester.run(() => response.promise);
  response.reject(new Error("offline"));
  await run;
  assert.deepEqual(states, ["testing", "failed"]);

  t.mock.timers.tick(2000);
  assert.deepEqual(states, ["testing", "failed", "idle"]);
});
