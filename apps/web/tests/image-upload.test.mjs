import assert from "node:assert/strict";
import test from "node:test";
import { processImageUpload } from "../src/lib/image-upload.ts";

const SETTINGS = {
  locale: "en",
  aiProvider: "ollama",
  ollamaUrl: "http://localhost:11434",
  ollamaModel: "llama3.2",
};

function createMockReaderHarness() {
  const reader = {
    result: null,
    onload: null,
    onerror: null,
    onabort: null,
    readCalls: 0,
    readAsDataURL() {
      this.readCalls += 1;
    },
  };
  return reader;
}

test("successful image load saves the note once and restores controls", async () => {
  const reader = createMockReaderHarness();
  let isProcessing = false;
  const errors = [];
  const created = [];

  const done = processImageUpload({
    file: new Blob(["img"]),
    settings: SETTINGS,
    createReader: () => reader,
    describeImage: async (base64) => `desc:${base64}`,
    createNote: async (content, type, imageUrl) => {
      created.push({ content, type, imageUrl });
    },
    onStart: () => {
      isProcessing = true;
    },
    onFinish: () => {
      isProcessing = false;
    },
    onError: (kind) => errors.push(kind),
  });

  assert.equal(isProcessing, true);
  assert.equal(reader.readCalls, 1);

  reader.result = "data:image/png;base64,QUJD";
  await reader.onload();
  await done;

  assert.equal(isProcessing, false);
  assert.deepEqual(errors, []);
  assert.deepEqual(created, [
    { content: "desc:QUJD", type: "image", imageUrl: "data:image/png;base64,QUJD" },
  ]);
});

test("image read error restores controls, reports feedback, and creates no note", async () => {
  const reader = createMockReaderHarness();
  let isProcessing = false;
  const errors = [];
  const created = [];

  const done = processImageUpload({
    file: new Blob(["img"]),
    settings: SETTINGS,
    createReader: () => reader,
    describeImage: async () => {
      throw new Error("should not run");
    },
    createNote: async (content, type, imageUrl) => {
      created.push({ content, type, imageUrl });
    },
    onStart: () => {
      isProcessing = true;
    },
    onFinish: () => {
      isProcessing = false;
    },
    onError: (kind) => errors.push(kind),
  });

  assert.equal(isProcessing, true);
  reader.onerror();
  await done;

  assert.equal(isProcessing, false);
  assert.deepEqual(errors, ["read_error"]);
  assert.deepEqual(created, []);
});

test("image read abort restores controls, reports feedback, and allows retry", async () => {
  const firstReader = createMockReaderHarness();
  const secondReader = createMockReaderHarness();
  let isProcessing = false;
  const errors = [];
  const created = [];

  const firstDone = processImageUpload({
    file: new Blob(["img"]),
    settings: SETTINGS,
    createReader: () => firstReader,
    describeImage: async () => "never",
    createNote: async (content, type, imageUrl) => {
      created.push({ content, type, imageUrl });
    },
    onStart: () => {
      isProcessing = true;
    },
    onFinish: () => {
      isProcessing = false;
    },
    onError: (kind) => errors.push(kind),
  });

  assert.equal(isProcessing, true);
  firstReader.onabort();
  await firstDone;

  assert.equal(isProcessing, false);
  assert.deepEqual(errors, ["read_aborted"]);
  assert.deepEqual(created, []);

  // Retry succeeds cleanly.
  const retryDone = processImageUpload({
    file: new Blob(["img2"]),
    settings: SETTINGS,
    createReader: () => secondReader,
    describeImage: async (b64) => `retry:${b64}`,
    createNote: async (content, type, imageUrl) => {
      created.push({ content, type, imageUrl });
    },
    onStart: () => {
      isProcessing = true;
    },
    onFinish: () => {
      isProcessing = false;
    },
    onError: (kind) => errors.push(kind),
  });

  secondReader.result = "data:image/png;base64,WVlZ";
  await secondReader.onload();
  await retryDone;

  assert.equal(isProcessing, false);
  assert.deepEqual(created, [
    { content: "retry:WVlZ", type: "image", imageUrl: "data:image/png;base64,WVlZ" },
  ]);
});
