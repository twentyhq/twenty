import { type AgentTriggerTargetSettings } from 'twenty-shared/application';

// The id is the one the agent gives the trigger: run threads are keyed on it
export type RunnableAgentTrigger = AgentTriggerTargetSettings & { id: string };
