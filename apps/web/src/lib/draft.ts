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
