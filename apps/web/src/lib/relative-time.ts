import type { Translations } from "./i18n";
import type { Note } from "./notes";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatRelativeTime(dateStr: string, t: Translations, now: number): string {
  const date = new Date(dateStr);
  const age = now - date.getTime();
  if (age < MINUTE) return t.justNow;
  if (age < HOUR) return t.minutesAgo(Math.floor(age / MINUTE));
  if (age < DAY) return t.hoursAgo(Math.floor(age / HOUR));
  return date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
}

/** Share a single timeout across cards, aligned to their creation times. */
export function watchRelativeTime(
  notes: readonly Pick<Note, "createdAt">[],
  publish: (now: number) => void,
  page: Document = document,
) {
  const timestamps = notes.map(note => Date.parse(note.createdAt));
  let timer: ReturnType<typeof setTimeout> | undefined;

  function refresh() {
    clearTimeout(timer);
    if (page.hidden) return;

    const now = Date.now();
    publish(now);
    let delay = Infinity;
    for (const createdAt of timestamps) {
      const age = now - createdAt;
      if (!Number.isFinite(age) || age >= DAY) continue;
      const unit = age < HOUR ? MINUTE : HOUR;
      delay = Math.min(delay, age < 0 ? MINUTE - age : unit - (age % unit));
    }
    // Limit the delay for future-dated notes to avoid overflowing setTimeout.
    if (Number.isFinite(delay)) timer = setTimeout(refresh, Math.min(delay, DAY));
  }

  page.addEventListener("visibilitychange", refresh);
  refresh();
  return () => {
    clearTimeout(timer);
    page.removeEventListener("visibilitychange", refresh);
  };
}
