import assert from "node:assert/strict";
import test from "node:test";
import { autosizeTextarea } from "../src/lib/textarea.ts";

/** Minimal offline DOM stand-in: style.height starts at rows=1 and scrollHeight is controlled. */
function textarea(lines, lineHeight = 24) {
  const el = {
    style: { height: "" },
    scrollHeight: 0,
  };
  Object.defineProperty(el, "scrollHeight", {
    get() {
      return el.style.height === "auto" ? lines * lineHeight : lineHeight;
    },
  });
  return el;
}

test("a three-line draft is sized on mount and after an ask-view remount", () => {
  const first = textarea(3);
  autosizeTextarea(first);
  assert.equal(first.style.height, "72px");

  // Switching to Ask unmounts the capture textarea; returning recreates it with rows=1.
  const remounted = textarea(3);
  assert.equal(remounted.style.height, "");
  autosizeTextarea(remounted);
  assert.equal(remounted.style.height, "72px");
});

test("empty and single-line drafts avoid extra blank space", () => {
  for (const lines of [0, 1]) {
    const el = textarea(lines);
    autosizeTextarea(el);
    assert.equal(el.style.height, `${lines * 24}px`);
  }
});

test("a missing element is ignored", () => {
  assert.doesNotThrow(() => autosizeTextarea(null));
});
