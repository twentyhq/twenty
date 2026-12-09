import { INBOX_ATTENTION_LEVEL } from '@/ai/constants/inbox-attention-level.const';

export const INBOX_ATTENTION_LEVELS = Object.values(INBOX_ATTENTION_LEVEL);

export type InboxAttentionLevel = (typeof INBOX_ATTENTION_LEVELS)[number];
