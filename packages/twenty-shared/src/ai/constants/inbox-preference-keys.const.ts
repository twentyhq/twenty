export const INBOX_PREFERENCE_KEYS = [
  'DIRECT_MESSAGE',
  'MENTION',
  'ASSIGNED_INPUT',
  'ASSIGNED',
  'FOLLOWED',
] as const;

export type InboxPreferenceKey = (typeof INBOX_PREFERENCE_KEYS)[number];
