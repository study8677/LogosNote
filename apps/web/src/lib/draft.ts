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

type DraftKey = Pick<import("react").KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "preventDefault"> & {
  nativeEvent: Pick<KeyboardEvent, "isComposing">;
};

export function handleDraftShortcut(event: DraftKey, draft: string, submit: () => void) {
  if (event.nativeEvent.isComposing) return;
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    if (draft.trim()) submit();
  }
}
