/** Save the submitted text, then clear the draft if it is still current. */
export async function saveTextDraft(
  draft: string,
  getRevision: () => number,
  save: (draft: string) => Promise<void>,
  clear: () => void,
) {
  const submittedRevision = getRevision();
  await save(draft);
  if (getRevision() === submittedRevision) clear();
}

export type TextDraftSubmitResult =
  | { ok: true }
  | { ok: false; error: unknown };

/**
 * Submit a text draft, reporting failure instead of throwing so the caller
 * can show feedback and re-enable retry. On failure the editor is never
 * written to: whatever it currently holds, the submitted draft or a newer
 * edit typed while saving, stays untouched for the retry.
 */
export async function submitTextDraft(
  draft: string,
  getRevision: () => number,
  save: (draft: string) => Promise<void>,
  clear: () => void,
): Promise<TextDraftSubmitResult> {
  try {
    await saveTextDraft(draft, getRevision, save, clear);
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}
