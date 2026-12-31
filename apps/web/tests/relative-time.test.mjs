import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import test from "node:test";
import { getTranslations } from "../src/lib/i18n.ts";
import { formatRelativeTime, watchRelativeTime } from "../src/lib/relative-time.ts";

const start = Date.UTC(2026, 0, 4, 12, 23, 17, 500);
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const note = age => ({ createdAt: new Date(start - age).toISOString() });

for (const [locale, before, after] of [
  ["zh", ["刚刚", "59 分钟前", "23 小时前"], ["1 分钟前", "1 小时前"]],
  ["en", ["Just now", "59 mins ago", "23 hours ago"], ["1 min ago", "1 hour ago"]],
]) {
  test(`idle labels cross minute, hour and day boundaries (${locale})`, t => {
    t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: start });
    const notes = [note(minute - 1), note(hour - 1), note(day - 1)];
    const absolute = new Date(notes[2].createdAt).toLocaleTimeString("zh-CN", {
      hour: "2-digit", minute: "2-digit",
    });
    const translations = getTranslations(locale);
    let labels;
    const stop = watchRelativeTime(notes, now => {
      labels = notes.map(n => formatRelativeTime(n.createdAt, translations, now));
    }, new EventTarget());
    t.after(stop);
    assert.deepEqual(labels, before);
    t.mock.timers.tick(1);
    assert.deepEqual(labels, [...after, absolute]);
  });
}

test("one shared timer follows the next note boundary and stops after the last day", t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: start });
  const schedule = t.mock.method(globalThis, "setTimeout");
  const ticks = [];
  const notes = [note(day - 30), note(day - 10), note(day - 10), note(day), { createdAt: "invalid" }];
  const stop = watchRelativeTime(notes, now => ticks.push(now), new EventTarget());
  t.after(stop);
  assert.equal(schedule.mock.callCount(), 1);
  t.mock.timers.tick(9);
  assert.deepEqual(ticks, [start]);
  t.mock.timers.tick(1);
  t.mock.timers.tick(20);
  assert.deepEqual(ticks, [start, start + 10, start + 30]);
  assert.equal(schedule.mock.callCount(), 2);
});

test("a future timestamp stays at just now until its own first minute", t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: start });
  const future = note(-30_000);
  const labels = [];
  const stop = watchRelativeTime([future], now => {
    labels.push(formatRelativeTime(future.createdAt, getTranslations("en"), now));
  }, new EventTarget());
  t.after(stop);
  t.mock.timers.tick(minute + 29_999);
  assert.deepEqual(labels, ["Just now"]);
  t.mock.timers.tick(1);
  assert.deepEqual(labels, ["Just now", "1 min ago"]);
});

test("visibility changes resume from the current time and cleanup cancels all work", t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: start });
  const page = new EventTarget();
  const ticks = [];
  const stop = watchRelativeTime([note(0)], now => ticks.push(now), page);
  assert.equal(getEventListeners(page, "visibilitychange").length, 1);
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(hour + 15);
  assert.deepEqual(ticks, [start]);
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  assert.deepEqual(ticks, [start, start + hour + 15]);
  t.mock.timers.tick(hour - 15);
  assert.deepEqual(ticks, [start, start + hour + 15, start + 2 * hour]);
  stop();
  assert.equal(getEventListeners(page, "visibilitychange").length, 0);
  page.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(hour);
  assert.equal(ticks.length, 3);
});
