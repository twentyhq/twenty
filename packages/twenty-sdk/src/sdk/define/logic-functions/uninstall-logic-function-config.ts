import type { LogicFunctionConfig } from '@/sdk/define/logic-functions/logic-function-config';
import type { UninstallHandler } from '@/sdk/define/logic-functions/uninstall-payload-type';

export type UninstallLogicFunctionConfig = Omit<
  LogicFunctionConfig,
  | 'triggers'
  | 'cronTriggerSettings'
  | 'databaseEventTriggerSettings'
  | 'eventTriggerSettings'
  | 'httpRouteTriggerSettings'
  | 'toolTriggerSettings'
  | 'workflowActionTriggerSettings'
  | 'requiredPermissionFlagUniversalIdentifiers'
  | 'handler'
> & {
  handler: UninstallHandler;
};
