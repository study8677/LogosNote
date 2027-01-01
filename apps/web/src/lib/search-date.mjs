export function formatSearchResultDateTime(dateStr, locale, timeZone) {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  const resolvedLocale = locale === "zh" ? "zh-CN" : locale || "en-US";
  try {
    return new Intl.DateTimeFormat(resolvedLocale, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      ...(timeZone ? { timeZone } : {}),
    }).format(parsed);
  } catch {
    return null;
  }
}
