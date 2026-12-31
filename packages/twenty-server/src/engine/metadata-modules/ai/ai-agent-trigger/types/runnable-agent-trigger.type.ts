import { type AgentTriggerTargetSettings } from 'twenty-shared/application';

export type RunnableAgentTrigger = AgentTriggerTargetSettings & {
  universalIdentifier: string;
};
