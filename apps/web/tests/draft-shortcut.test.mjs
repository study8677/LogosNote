import assert from "node:assert/strict";
import test from "node:test";
import { handleDraftShortcut } from "../src/lib/draft.ts";

for (const modifier of ["ctrlKey", "metaKey"]) {
  test(`${modifier}+Enter waits for composition to finish`, () => {
    const actions = [];
    const event = {
      key: "Enter",
      ctrlKey: false,
      metaKey: false,
      [modifier]: true,
      nativeEvent: { isComposing: true },
      preventDefault: () => actions.push("prevent"),
    };
    const submit = () => actions.push("save");
    handleDraftShortcut(event, "未完成", submit);
    assert.deepEqual(actions, []);
    event.nativeEvent.isComposing = false;
    handleDraftShortcut({ ...event, [modifier]: false }, "完成", submit);
    handleDraftShortcut({ ...event, key: "a" }, "完成", submit);
    handleDraftShortcut(event, "  ", submit);
    assert.ok(!actions.includes("save"));
    actions.length = 0;
    handleDraftShortcut(event, "完成", submit);
    assert.deepEqual(actions, ["prevent", "save"]);
  });
}
