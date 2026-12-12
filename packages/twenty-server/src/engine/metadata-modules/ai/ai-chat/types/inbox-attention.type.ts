import { type InboxAttentionSummary } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-attention-summary.type';
import { type InboxTriageCounts } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-triage-counts.type';

export type InboxAttention = InboxAttentionSummary & {
  triageCounts: InboxTriageCounts;
};
