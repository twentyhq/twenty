import { type AgentChatInboxState } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';

const toIsoTimestamp = (value: Date | null): string | null =>
  isDefined(value) ? new Date(value).toISOString() : null;

export const toAgentChatInboxState = (
  participant: AgentChatThreadParticipantRow,
): AgentChatInboxState => ({
  lastReadAt: toIsoTimestamp(participant.lastReadAt),
  archivedAt: toIsoTimestamp(participant.archivedAt),
  snoozedUntil: toIsoTimestamp(participant.snoozedUntil),
  isSubscribed: participant.isSubscribed,
  lastMentionedAt: toIsoTimestamp(participant.lastMentionedAt),
  mentionsResolvedAt: toIsoTimestamp(participant.mentionsResolvedAt),
});
