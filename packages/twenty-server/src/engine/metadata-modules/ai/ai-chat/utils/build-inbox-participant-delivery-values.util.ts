import { type AgentChatInboxState } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildNextAgentChatLastMentionedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-next-agent-chat-last-mentioned-at.util';

export const buildInboxParticipantDeliveryValues = ({
  participant,
  isMentioned,
}: {
  participant: AgentChatThreadParticipantRow | null;
  isMentioned: boolean;
}): Partial<AgentChatInboxState> => {
  if (!isDefined(participant)) {
    return {
      lastMentionedAt: isMentioned ? new Date().toISOString() : null,
    };
  }

  return {
    lastReadAt: null,
    archivedAt: null,
    snoozedUntil: null,
    isSubscribed: true,
    ...(isMentioned
      ? { lastMentionedAt: buildNextAgentChatLastMentionedAt(participant) }
      : {}),
  };
};
