import { type AgentChatInboxState } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';

export const buildInboxParticipantSnoozeEndValues = ({
  participant,
}: {
  participant: AgentChatThreadParticipantRow | null;
}): Partial<AgentChatInboxState> | null =>
  isDefined(participant) ? { archivedAt: null } : null;
