import assert from "node:assert/strict";
import test from "node:test";
import { formatSearchResultDateTime } from "../src/lib/search-date.mjs";

test("formats en and zh localized creation date and time", () => {
  const iso = "2026-05-10T08:30:00.000Z";
  const en = formatSearchResultDateTime(iso, "en", "UTC");
  const zh = formatSearchResultDateTime(iso, "zh", "UTC");
  assert.ok(en && en.includes("2026"));
  assert.ok(zh && zh.includes("2026"));
  assert.notEqual(en, zh);
});

test("distinguishes same-day notes with different times", () => {
  const m = formatSearchResultDateTime("2026-05-10T09:15:00.000Z", "en", "UTC");
  const e = formatSearchResultDateTime("2026-05-10T21:45:00.000Z", "en", "UTC");
  assert.ok(m && e);
  assert.notEqual(m, e);
});

test("handles invalid timestamps safely", () => {
  for (const bad of ["not-a-date", "", null, undefined]) {
    assert.equal(formatSearchResultDateTime(bad, "en", "UTC"), null);
  }
});

test("handles cross-day and cross-year timezone boundaries", () => {
  const iso = "2026-12-31T18:00:00.000Z";
  assert.ok(formatSearchResultDateTime(iso, "en", "UTC").includes("Dec 31, 2026"));
  assert.ok(formatSearchResultDateTime(iso, "en", "Asia/Shanghai").includes("Jan 1, 2027"));
});
