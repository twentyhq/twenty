import { type LogicFunction } from '@/logic-functions/types/LogicFunction';

export type CoreLogicFunctionTableRow = Pick<
  LogicFunction,
  | 'id'
  | 'name'
  | 'applicationId'
  | 'updatedAt'
  | 'triggerTypes'
  | 'serverRouteTriggerSettings'
  | 'toolTriggerSettings'
  | 'workflowActionTriggerSettings'
> & {
  applicationName: string;
};
