import {
  INBOX_ATTENTION_LEVELS,
  type InboxAttentionLevel,
} from '@/ai/constants/inbox-attention-levels.const';

export const getLoudestInboxAttentionLevel = (
  levels: InboxAttentionLevel[],
): InboxAttentionLevel =>
  levels.reduce<InboxAttentionLevel>(
    (loudestLevel, level) =>
      INBOX_ATTENTION_LEVELS.indexOf(level) >
      INBOX_ATTENTION_LEVELS.indexOf(loudestLevel)
        ? level
        : loudestLevel,
    'NONE',
  );
