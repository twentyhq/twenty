import { type InboxAttentionLevel } from '@/ai/constants/inbox-attention-levels.const';
import { type InboxAttentionReason } from '@/ai/constants/inbox-attention-reasons.const';
import { type InboxThreadNeed } from '@/ai/types/InboxThreadNeed';

export type InboxThreadAttention = {
  level: InboxAttentionLevel;
  reasons: InboxAttentionReason[];
  need: InboxThreadNeed;
};
