/** What an instructor types to confirm deleting a course: its code, or "delete" when it has none yet. */
export function deleteConfirmWord(code: string | null | undefined): string {
  return code?.trim() || 'delete';
}
