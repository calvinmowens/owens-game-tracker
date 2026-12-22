/** Shared ConfirmDialog copy for deleting an in-progress score draft. */
export function inProgressDeleteDialogTitle(gameName: string): string {
  return `Delete in-progress ${gameName}?`;
}

export const IN_PROGRESS_DELETE_DESCRIPTION =
  "This draft will be removed from In progress. This cannot be undone.";