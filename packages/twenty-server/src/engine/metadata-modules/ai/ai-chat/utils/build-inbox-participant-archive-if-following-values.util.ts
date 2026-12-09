import { type AgentChatInboxState } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildInboxActionParticipantValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-action-participant-values.util';

export const buildInboxParticipantArchiveIfFollowingValues = ({
  participant,
  writtenAt,
}: {
  participant: AgentChatThreadParticipantRow | null;
  writtenAt: Date;
}): Partial<AgentChatInboxState> | null =>
  isDefined(participant) && participant.isSubscribed
    ? buildInboxActionParticipantValues({
        action: AgentChatInboxAction.ARCHIVE,
        participant,
        writtenAt,
      })
    : null;
