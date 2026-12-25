export type AIStatus = "checking" | "online" | "offline";

export function createAIStatusCoordinator<TSettings>(
  checkFn: (settings: TSettings) => Promise<boolean>,
  onStatus: (status: AIStatus) => void,
) {
  let latestRevision = 0;

  return {
    refresh(settings: TSettings): Promise<boolean> {
      const revision = ++latestRevision;
      return checkFn(settings).then((ok) => {
        if (revision === latestRevision) {
          onStatus(ok ? "online" : "offline");
        }
        return ok;
      });
    },
    invalidate(): void {
      latestRevision++;
    },
  };
}
