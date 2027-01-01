import type { Locale } from "@/lib/i18n";
import type { SearchResult } from "@/lib/search";

export default function SearchResults({
  results,
  locale,
}: {
  results: SearchResult[];
  locale: Locale;
}) {
  return (
    <div className="space-y-3">
      {results.map((result) => (
        <article
          key={result.note.id}
          className="rounded-lg border border-border bg-background p-4 hover:bg-hover"
        >
          <div className="flex items-center justify-between mb-2">
            {result.note.title && (
              <h3 className="font-medium">{result.note.title}</h3>
            )}
            <span className="text-xs text-secondary">
              {Math.round(result.score * 100)}% {locale === "zh" ? "相关" : "match"}
            </span>
          </div>
          <p className="text-sm text-foreground/80 line-clamp-2">
            {result.note.content}
          </p>
          {result.note.type === "voice" && result.note.imageUrl?.trim() && (
            <audio
              src={result.note.imageUrl}
              controls
              preload="none"
              aria-label={
                locale === "zh"
                  ? `播放语音笔记${result.note.title?.trim() ? `：${result.note.title}` : ""}`
                  : `Play voice memo${result.note.title?.trim() ? `: ${result.note.title}` : ""}`
              }
              className="mt-3 w-full"
            />
          )}
          {result.highlights.length > 0 && (
            <p className="mt-2 text-xs text-accent">
              ...{result.highlights[0]}...
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
