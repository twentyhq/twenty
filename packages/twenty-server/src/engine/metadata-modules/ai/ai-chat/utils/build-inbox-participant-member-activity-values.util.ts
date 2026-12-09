import { type AgentChatInboxState } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';

export const buildInboxParticipantMemberActivityValues = ({
  participant,
  lastActivityAt,
}: {
  participant: AgentChatThreadParticipantRow | null;
  lastActivityAt: string | null;
}): Partial<AgentChatInboxState> => {
  if (!isDefined(participant)) {
    return { lastReadAt: lastActivityAt, isSubscribed: true };
  }

  const isReadPastActivity =
    isDefined(participant.lastReadAt) &&
    (!isDefined(lastActivityAt) ||
      new Date(participant.lastReadAt) > new Date(lastActivityAt));

  return {
    ...(isReadPastActivity ? {} : { lastReadAt: lastActivityAt }),
    archivedAt: null,
    snoozedUntil: null,
    isSubscribed: true,
  };
};
