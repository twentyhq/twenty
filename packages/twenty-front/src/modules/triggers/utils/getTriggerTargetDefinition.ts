import { AGENT_TRIGGER_TARGET_DEFINITION } from '@/triggers/constants/AgentTriggerTargetDefinition';
import { LOGIC_FUNCTION_TRIGGER_TARGET_DEFINITION } from '@/triggers/constants/LogicFunctionTriggerTargetDefinition';
import { type TriggerTargetDefinition } from '@/triggers/types/TriggerTargetDefinition';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';

export const getTriggerTargetDefinition = (
  targetId: TriggerTargetId,
): TriggerTargetDefinition =>
  'agentId' in targetId
    ? AGENT_TRIGGER_TARGET_DEFINITION
    : LOGIC_FUNCTION_TRIGGER_TARGET_DEFINITION;
