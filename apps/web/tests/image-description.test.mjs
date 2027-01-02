import assert from "node:assert/strict";
import test from "node:test";
import { describeImage } from "../src/lib/ai.ts";

const image = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const providers = [
  { aiProvider: "ollama", ollama: { url: "http://localhost:11434" } },
  { aiProvider: "openai", openai: { apiKey: "test" } },
];

for (const settings of providers) {
  for (const [content, expected] of [
    ["", "[图片]"],
    ["   ", "[图片]"],
    ["\t\n", "[图片]"],
    ["\u3000", "[图片]"],
    ["  A blue sky  ", "  A blue sky  "],
  ]) {
    test(`${settings.aiProvider} image description ${JSON.stringify(content)}`, async t => {
      const response = settings.aiProvider === "ollama"
        ? { response: content }
        : { choices: [{ message: { content } }] };
      const request = t.mock.method(globalThis, "fetch", async () => Response.json(response));

      const description = await describeImage(image, settings);

      assert.equal(description, expected);
      assert.equal(request.mock.callCount(), 1);
    });
  }
}
