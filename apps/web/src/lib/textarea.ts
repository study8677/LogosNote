/** Size a capture textarea to its content, even when it was just remounted with rows=1. */
export function autosizeTextarea(el: HTMLTextAreaElement | null): void {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}
