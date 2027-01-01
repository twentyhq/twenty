import { type LogicFunction } from '@/logic-functions/types/LogicFunction';

export const getLogicFunctionLabel = (
  logicFunction: Pick<LogicFunction, 'name' | 'workflowActionTriggerSettings'>,
): string =>
  logicFunction.workflowActionTriggerSettings?.label ?? logicFunction.name;
