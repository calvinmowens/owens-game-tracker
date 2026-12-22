const draftCreateCache = new Map<string, Promise<string>>();

export function releaseDraftCreate(sessionKey: string) {
  draftCreateCache.delete(sessionKey);
}

export function clearDraftCreateCache() {
  draftCreateCache.clear();
}

export function ensureDraftCreate(
  sessionKey: string,
  create: () => Promise<string>,
): Promise<string> {
  let pending = draftCreateCache.get(sessionKey);
  if (!pending) {
    pending = create().catch((err) => {
      draftCreateCache.delete(sessionKey);
      throw err;
    });
    draftCreateCache.set(sessionKey, pending);
  }
  return pending;
}
