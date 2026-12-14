import { type InboxAttentionLevel } from '@/ai/constants/inbox-attention-levels.const';

export type InboxPreference = {
  badge: InboxAttentionLevel;
  push: boolean;
};
