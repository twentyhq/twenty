export const INBOX_ATTENTION_REASONS = [
  'DIRECT_MESSAGE',
  'MENTION',
  'ASSIGNED',
  'FOLLOWED',
] as const;

export type InboxAttentionReason = (typeof INBOX_ATTENTION_REASONS)[number];
