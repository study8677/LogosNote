import assert from "node:assert/strict";
import test from "node:test";
import { handleRecording } from "../src/lib/recording.ts";

function stopRecording(t, chunks) {
  const events = [];
  const tracks = [{ stop: t.mock.fn() }, { stop: t.mock.fn() }];
  const recorder = { stream: { getTracks: () => tracks } };
  const reads = [];
  const originalReader = globalThis.FileReader;
  t.after(() => {
    if (originalReader === undefined) delete globalThis.FileReader;
    else globalThis.FileReader = originalReader;
  });
  globalThis.FileReader = class {
    readAsDataURL(blob) {
      reads.push(blob);
      this.result = "data:audio/webm;base64,YWI=";
      this.onload();
    }
  };

  handleRecording(recorder, {
    onStop: () => events.push("stopped"),
    onEmpty: () => events.push("retry"),
    onAudio: (url) => events.push(url),
  });
  for (const chunk of chunks) recorder.ondataavailable({ data: new Blob([chunk]) });
  recorder.onstop();

  for (const track of tracks) assert.equal(track.stop.mock.callCount(), 1);
  return { events, reads };
}

for (const chunks of [[], [""], ["", "", ""]]) {
  test(`a recording with ${chunks.length} empty chunks prompts a retry without saving`, (t) => {
    const { events, reads } = stopRecording(t, chunks);
    assert.deepEqual(events, ["stopped", "retry"]);
    assert.equal(reads.length, 0);
  });
}

test("nonempty chunks produce a single voice memo in recording order", async (t) => {
  const { events, reads } = stopRecording(t, ["", "a", "", "b"]);
  assert.deepEqual(events, ["stopped", "data:audio/webm;base64,YWI="]);
  assert.equal(reads.length, 1);
  assert.equal(reads[0].type, "audio/webm");
  assert.equal(await reads[0].text(), "ab");
});
