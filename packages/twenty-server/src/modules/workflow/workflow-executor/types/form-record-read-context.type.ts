import { type WorkflowExecutionContext } from 'src/modules/workflow/workflow-executor/types/workflow-execution-context.type';

export type FormRecordReadContext = Pick<
  WorkflowExecutionContext,
  'authContext'
> & {
  shouldBypassPermissionChecks: boolean;
};
