import { type LogicFunction } from '@/logic-functions/types/LogicFunction';

export type CoreLogicFunctionTriggerFields = Pick<
  LogicFunction,
  | 'triggerTypes'
  | 'serverRouteTriggerSettings'
  | 'toolTriggerSettings'
  | 'workflowActionTriggerSettings'
>;
