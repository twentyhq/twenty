export const computeInboxThreadSnoozeRemainingDelay = (
  snoozedUntil: string,
): number => Math.max(new Date(snoozedUntil).getTime() - Date.now(), 0);
