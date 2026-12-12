import { type AgentChatStreamClaim } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-stream-recovery.service';

export type AgentRunStream = {
  claim: AgentChatStreamClaim;
  abortSignal: AbortSignal;
};
