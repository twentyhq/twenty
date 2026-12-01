const SNOOZE_UNTIL_HOUR = 9;

// A snoozed thread comes back the next morning
export const getSnoozeUntil = (now: Date = new Date()): Date => {
  const snoozeUntil = new Date(now);

  snoozeUntil.setDate(snoozeUntil.getDate() + 1);
  snoozeUntil.setHours(SNOOZE_UNTIL_HOUR, 0, 0, 0);

  return snoozeUntil;
};
