import assert from "node:assert/strict";
import test from "node:test";
import { describeImage } from "../src/lib/ai.ts";
import { capturePage } from "./capture-page.mjs";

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
    const response = settings.aiProvider === "ollama"
      ? { response: content }
      : { choices: [{ message: { content } }] };

    test(`${settings.aiProvider} image description ${JSON.stringify(content)}`, async t => {
      const request = t.mock.method(globalThis, "fetch", async () => Response.json(response));

      const description = await describeImage(image, settings);

      assert.equal(description, expected);
      assert.equal(request.mock.callCount(), 1);
    });

    test(`${settings.aiProvider} saves one image for ${JSON.stringify(content)}`, async t => {
      const request = t.mock.method(globalThis, "fetch", async () => Response.json(response));
      const page = capturePage(t, { ...settings, locale: "en" });
      const dataUrl = `data:image/png;base64,${image}`;
      await page.upload({ target: { files: [{ dataUrl }] } });
      assert.equal(request.mock.callCount(), 0);
      assert.equal(page.addNote.mock.callCount(), 0);
      await page.reader.onload();

      assert.equal(request.mock.callCount(), 1);
      assert.equal(page.addNote.mock.callCount(), 1);
      const saved = page.loadNotes();
      assert.equal(saved.length, 1);
      assert.equal(saved[0].type, "image");
      assert.equal(saved[0].imageUrl, dataUrl);
      assert.equal(saved[0].content, expected.trim());
    });
  }
}

test("blank text is still rejected while ordinary text saves", async t => {
  const page = capturePage(t, { aiProvider: "none", locale: "en" });
  page.edit({ target: { value: " \t\n\u3000" } });
  page.render();
  await page.save();
  assert.equal(page.addNote.mock.callCount(), 0);
  assert.deepEqual(page.loadNotes(), []);

  page.edit({ target: { value: "A note" } });
  page.render();
  await page.save();
  assert.deepEqual(page.loadNotes().map(note => [note.type, note.content]), [["text", "A note"]]);
});
