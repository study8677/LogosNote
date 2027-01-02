import assert from "node:assert/strict";
import test from "node:test";
import { generateTitle } from "../src/lib/settings.ts";

const offline = { aiProvider: "none" };

for (const character of ["🎵", "𠮷"]) {
  test(`keeps ${character} intact at the truncation boundary`, async () => {
    const prefix = "a".repeat(26) + character;
    assert.equal(await generateTitle(prefix + "abcd", offline), prefix + "...");
    assert.equal(await generateTitle(prefix + "abc", offline), prefix + "abc");
  });
}

test("offline titles trim only the first line and keep the existing length limit", async () => {
  assert.equal(await generateTitle("  早安 hello  \nnext line", offline), "早安 hello");
  assert.equal(await generateTitle("  \nnext line", offline), "");
  assert.equal(await generateTitle("x".repeat(31), offline), "x".repeat(27) + "...");
});
