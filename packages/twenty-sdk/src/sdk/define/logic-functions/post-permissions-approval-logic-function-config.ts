import type { LogicFunctionConfig } from '@/sdk/define/logic-functions/logic-function-config';
import type { PostPermissionsApprovalHandler } from '@/sdk/define/logic-functions/post-permissions-approval-payload-type';

export type PostPermissionsApprovalLogicFunctionConfig = Omit<
  LogicFunctionConfig,
  | 'cronTriggerSettings'
  | 'databaseEventTriggerSettings'
  | 'eventTriggerSettings'
  | 'httpRouteTriggerSettings'
  | 'toolTriggerSettings'
  | 'workflowActionTriggerSettings'
  | 'handler'
> & {
  handler: PostPermissionsApprovalHandler;
};
