import { type InboxStreamClaim } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';

export type AgentRunStream = {
  claim: InboxStreamClaim;
  abortSignal: AbortSignal;
};
