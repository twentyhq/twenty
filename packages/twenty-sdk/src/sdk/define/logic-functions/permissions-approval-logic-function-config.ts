import type { LogicFunctionConfig } from '@/sdk/define/logic-functions/logic-function-config';
import type { PermissionsApprovalHandler } from '@/sdk/define/logic-functions/permissions-approval-payload-type';

export type PermissionsApprovalLogicFunctionConfig = Omit<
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
  handler: PermissionsApprovalHandler;
};
