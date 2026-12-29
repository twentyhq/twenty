import { type DispatchableCronTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type AgentTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';

export const getAgentTriggerCronSpreadIdentifier = ({
  target,
}: Pick<DispatchableCronTrigger<AgentTriggerTarget>, 'target'>): string =>
  target.agentTriggerId;
