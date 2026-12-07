export const INBOX_ATTENTION_LEVELS = ['NONE', 'GRAY', 'RED'] as const;

export type InboxAttentionLevel = (typeof INBOX_ATTENTION_LEVELS)[number];
