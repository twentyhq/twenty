// TODO(@bosiraphael): remove once the inbox list reads saved views; views with a ViewPresetFilter replace these tabs (twentyhq/core-team-issues#3209)
export const INBOX_THREAD_PRESET_FILTER = {
  OPEN: 'active',
  NEEDS_INPUT: 'needsInput',
  MENTIONS: 'mentions',
  ASSIGNED_TO_ME: 'assigned',
  ASSIGNED_TO_ANYONE: 'assignedToAnyone',
  UNASSIGNED: 'unassigned',
  SNOOZED: 'snoozed',
  DONE: 'done',
} as const;

export type InboxThreadPresetFilter =
  (typeof INBOX_THREAD_PRESET_FILTER)[keyof typeof INBOX_THREAD_PRESET_FILTER];
