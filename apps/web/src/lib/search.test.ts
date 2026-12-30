import assert from "node:assert/strict";
import test from "node:test";
import { formatSearchRelevanceScore, semanticSearch } from "./search";
import type { Note } from "./notes";

function makeSyntheticNote(id: string, title: string, content: string): Note {
    return {
        id,
        title,
        content,
        createdAt: "2026-01-01T00:00:00.000Z",
        type: "text",
    };
}

test("formatSearchRelevanceScore renders bounded-free relevance scores in English and Chinese", () => {
    assert.equal(formatSearchRelevanceScore(0.85, "en"), "Relevance 0.85");
    assert.equal(formatSearchRelevanceScore(0.85, "zh"), "相关度 0.85");
    assert.equal(formatSearchRelevanceScore(1.3, "en"), "Relevance 1.30");
    assert.equal(formatSearchRelevanceScore(1.5, "zh"), "相关度 1.50");
    assert.equal(formatSearchRelevanceScore(2.1, "en"), "Relevance 2.10");
    assert.equal(formatSearchRelevanceScore(0, "en"), "Relevance 0.00");
    assert.equal(formatSearchRelevanceScore(-0.5, "zh"), "相关度 0.00");
    assert.equal(formatSearchRelevanceScore(Number.NaN, "en"), "Relevance 0.00");
});

test("repeated-keyword synthetic notes with scores above 1 never display >100% match badges", () => {
    const notes: Note[] = [
        makeSyntheticNote(
            "n1",
            "Graph search guide",
            "graph graph graph graph graph search algorithms and graph traversal notes"
        ),
        makeSyntheticNote(
            "n2",
            "Weekly plan",
            "Review graph notes once this afternoon"
        ),
    ];

    const results = semanticSearch("graph", notes);
    assert.equal(results.length, 2);
    assert.equal(results[0].note.id, "n1");
    assert.ok(results[0].score > 1, `expected score > 1, got ${results[0].score}`);

    const enBadge = formatSearchRelevanceScore(results[0].score, "en");
    const zhBadge = formatSearchRelevanceScore(results[0].score, "zh");
    assert.ok(!enBadge.includes("%"));
    assert.ok(!zhBadge.includes("%"));
    assert.match(enBadge, /^Relevance \d+\.\d{2}$/);
    assert.match(zhBadge, /^相关度 \d+\.\d{2}$/);
});
