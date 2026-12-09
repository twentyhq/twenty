import {
  type AgentChatInboxState,
  getAgentChatMentionsResolvedAt,
  isAgentChatMentionUnresolved,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { toAgentChatInboxState } from 'src/engine/metadata-modules/ai/ai-chat/utils/to-agent-chat-inbox-state.util';

export const buildInboxParticipantMentionResolutionValues = ({
  participant,
}: {
  participant: AgentChatThreadParticipantRow | null;
}): Partial<AgentChatInboxState> | null => {
  if (!isDefined(participant)) {
    return null;
  }

  const state = toAgentChatInboxState(participant);

  return isAgentChatMentionUnresolved(state)
    ? { mentionsResolvedAt: getAgentChatMentionsResolvedAt(state) }
    : null;
};
