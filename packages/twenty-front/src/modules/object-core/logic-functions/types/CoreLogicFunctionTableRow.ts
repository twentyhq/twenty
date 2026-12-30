import { type LogicFunction } from '@/logic-functions/types/LogicFunction';

export type CoreLogicFunctionTableRow = Pick<
  LogicFunction,
  | 'id'
  | 'name'
  | 'applicationId'
  | 'updatedAt'
  | 'cronTriggerSettings'
  | 'databaseEventTriggerSettings'
  | 'httpRouteTriggerSettings'
  | 'serverRouteTriggerSettings'
  | 'toolTriggerSettings'
  | 'workflowActionTriggerSettings'
> & {
  applicationName: string;
};
