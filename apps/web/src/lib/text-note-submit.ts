export type TextNoteSubmitResult =
  | { ok: true; draft: "" }
  | { ok: false; draft: string; error: unknown };

// Run one text-note save. On failure the original draft is returned so the
// caller can keep it in the editor and let the user retry; on success the
// draft is cleared. Busy-state handling stays with the caller.
export async function submitTextNote(
  draft: string,
  createNote: (content: string) => Promise<void>,
): Promise<TextNoteSubmitResult> {
  try {
    await createNote(draft);
    return { ok: true, draft: "" };
  } catch (error) {
    return { ok: false, draft, error };
  }
}
