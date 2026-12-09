import { type AgentChatInboxState } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildInboxThreadReadCursor } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-read-cursor.util';

export const buildInboxParticipantAssignedValues = ({
  participant,
  isSelfAssigned,
  threadLastActivityAt,
}: {
  participant: AgentChatThreadParticipantRow | null;
  isSelfAssigned: boolean;
  threadLastActivityAt: Date | string | null;
}): Partial<AgentChatInboxState> => {
  if (!isDefined(participant)) {
    return {
      lastReadAt: isSelfAssigned
        ? buildInboxThreadReadCursor(threadLastActivityAt)
        : null,
      isSubscribed: true,
    };
  }

  return {
    ...(isSelfAssigned ? {} : { lastReadAt: null }),
    archivedAt: null,
    snoozedUntil: null,
    isSubscribed: true,
  };
};
