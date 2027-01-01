import { type AgentTriggerPayload } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/agent-trigger-payload.type';

// The events are capped, the count is not
export type ConversationTriggerRecordEventPayload = Extract<
  AgentTriggerPayload,
  { type: 'DATABASE_EVENT' }
> & {
  matchedEventCount: number;
};

export type ConversationTriggerPayload =
  | Extract<AgentTriggerPayload, { type: 'CRON' | 'APP_EVENT' }>
  | ConversationTriggerRecordEventPayload;
