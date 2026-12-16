import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';

export type InboxAttentionReasonDefinition = {
  appliesTo: (facts: InboxThreadFacts) => boolean;
};
