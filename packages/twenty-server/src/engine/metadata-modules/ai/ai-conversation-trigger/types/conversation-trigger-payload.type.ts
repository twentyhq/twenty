import { type AgentTriggerPayload } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/agent-trigger-payload.type';

export type ConversationTriggerEventPayload =
  // The events are capped, the count is not
  | (Extract<AgentTriggerPayload, { type: 'DATABASE_EVENT' }> & {
      matchedEventCount: number;
    })
  | Extract<AgentTriggerPayload, { type: 'APP_EVENT' }>;

export type ConversationTriggerPayload =
  | Extract<AgentTriggerPayload, { type: 'CRON' }>
  | ConversationTriggerEventPayload;
