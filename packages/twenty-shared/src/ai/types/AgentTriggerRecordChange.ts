import { type AgentTriggerPromptDetails } from '@/ai/types/AgentTriggerPromptDetails';

export type AgentTriggerRecordChange = Extract<
  AgentTriggerPromptDetails,
  { type: 'DATABASE_EVENT' }
>['records'][number];
