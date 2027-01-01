import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// Node's TypeScript stripping handles the existing .ts tests, but not TSX.
// Compile the actual search-results component so the fixture exercises its JSX.
const componentUrl = new URL("../src/components/SearchResults.tsx", import.meta.url);
const componentModule = { exports: {} };
const { outputText } = ts.transpileModule(readFileSync(componentUrl, "utf8"), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
});
new Function("require", "module", "exports", outputText)(
  createRequire(componentUrl),
  componentModule,
  componentModule.exports,
);
const SearchResults = componentModule.exports.default;

function result(id, type, imageUrl, content = "budget note") {
  return {
    note: { id, type, title: "Budget", content, createdAt: "2026-01-01", imageUrl },
    score: 0.75,
    highlights: ["budget"],
  };
}
const first = result("voice-a", "voice", "data:audio/wav;base64,QUFB", "first memo");
const second = result("voice-b", "voice", "data:audio/wav;base64,QkJC", "second memo");
const render = (results, locale = "en") =>
  renderToStaticMarkup(createElement(SearchResults, { results, locale }));

test("search voice playback is native, localized, and does not autoplay", () => {
  for (const [locale, label] of [["en", "Play voice memo: Budget"], ["zh", "播放语音笔记：Budget"]]) {
    const html = render([first], locale);
    const audio = html.match(/<audio\b[^>]*>/)?.[0];
    assert.ok(audio, "a saved voice memo must expose an audio player");
    assert.match(audio, /\bcontrols=""/);
    assert.ok(audio.includes('aria-label="' + label + '"'));
    assert.match(audio, /\bpreload="none"/);
    assert.doesNotMatch(audio, /\bautoplay(?:=|\s|>)/i);
  }
});

test("only voice results with nonempty sources render a player", () => {
  const html = render([
    result("text", "text", "data:audio/wav;base64,QUFB"),
    result("image", "image", "data:image/png;base64,QUFB"),
    result("missing", "voice", undefined),
    result("empty", "voice", ""),
    result("blank", "voice", "  "),
    first,
  ]);
  assert.equal((html.match(/<audio\b/g) || []).length, 1);
  assert.ok(html.includes('src="' + first.note.imageUrl + '"'));
});

test("similarly titled voices retain their own sources and text when reordered", () => {
  for (const results of [[first, second], [second, first]]) {
    const articles = [...render(results).matchAll(/<article\b.*?<\/article>/g)].map(match => match[0]);
    assert.equal(articles.length, 2);
    for (const [index, result] of results.entries()) {
      const article = articles[index];
      assert.ok(article.includes('src="' + result.note.imageUrl + '"'));
      assert.ok(article.includes(result.note.content));
      assert.ok(article.includes("...budget..."));
      assert.ok(article.includes("75% match"));
    }
  }
});
