import { type InboxAttentionReason } from '@/ai/constants/inbox-attention-reasons.const';
import { type InboxAttentionReasonDefinition } from '@/ai/types/InboxAttentionReasonDefinition';
import { isAgentChatMentionUnresolved } from '@/ai/utils/is-agent-chat-mention-unresolved.util';

export const INBOX_ATTENTION_REASON_DEFINITIONS = {
  DIRECT_MESSAGE: {
    appliesTo: (facts) =>
      facts.directMessageWorkspaceMemberIds.includes(facts.workspaceMemberId),
  },
  MENTION: {
    appliesTo: (facts) => isAgentChatMentionUnresolved(facts.participant),
  },
  ASSIGNED: {
    appliesTo: (facts) => facts.assigneeId === facts.workspaceMemberId,
  },
} as const satisfies Record<
  Exclude<InboxAttentionReason, 'FOLLOWED'>,
  InboxAttentionReasonDefinition
>;
