import { type AgentChatInboxState } from 'twenty-shared/ai';

import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';

export type BuildAgentChatThreadParticipantValues = (
  participant: AgentChatThreadParticipantRow | null,
) => Partial<AgentChatInboxState> | null;
