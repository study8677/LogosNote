import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readImageDataUrl } from "../src/lib/image-upload.ts";

class MockFileReader {
  result = null;
  error = null;
  onload = null;
  onerror = null;
  onabort = null;

  constructor(behavior) {
    this.behavior = behavior;
  }

  readAsDataURL(_blob) {
    queueMicrotask(() => this.behavior(this));
  }
}

describe("readImageDataUrl", () => {
  const blob = new Blob(["fake"], { type: "image/png" });

  it("resolves imageUrl and base64 payload on load", async () => {
    const data = await readImageDataUrl(
      blob,
      () =>
        new MockFileReader((reader) => {
          reader.result = "data:image/png;base64,ZmFrZQ==";
          reader.onload?.({});
        }),
    );

    assert.deepEqual(data, {
      imageUrl: "data:image/png;base64,ZmFrZQ==",
      base64: "ZmFrZQ==",
    });
  });

  it("rejects on reader error without hanging", async () => {
    await assert.rejects(
      readImageDataUrl(
        blob,
        () =>
          new MockFileReader((reader) => {
            reader.error = new Error("Read failed");
            reader.onerror?.({});
          }),
      ),
      /Read failed/,
    );
  });

  it("rejects with AbortError when reading is aborted", async () => {
    await assert.rejects(
      readImageDataUrl(
        blob,
        () =>
          new MockFileReader((reader) => {
            reader.onabort?.({});
          }),
      ),
      (err) => err instanceof Error && err.name === "AbortError",
    );
  });

  it("rejects when load fires with invalid result data", async () => {
    await assert.rejects(
      readImageDataUrl(
        blob,
        () =>
          new MockFileReader((reader) => {
            reader.result = "not-a-data-url";
            reader.onload?.({});
          }),
      ),
      /Invalid image data/,
    );
  });
});
