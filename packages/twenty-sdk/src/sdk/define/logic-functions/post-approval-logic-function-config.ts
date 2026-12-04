import type { LogicFunctionConfig } from '@/sdk/define/logic-functions/logic-function-config';
import type { PostApprovalHandler } from '@/sdk/define/logic-functions/post-approval-payload-type';

export type PostApprovalLogicFunctionConfig = Omit<
  LogicFunctionConfig,
  | 'cronTriggerSettings'
  | 'databaseEventTriggerSettings'
  | 'eventTriggerSettings'
  | 'httpRouteTriggerSettings'
  | 'toolTriggerSettings'
  | 'workflowActionTriggerSettings'
  | 'handler'
> & {
  handler: PostApprovalHandler;
};
