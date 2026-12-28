import { type ItemPermissionFlagType } from 'twenty-shared/application';

export type CoreWorkflowPermissionFlag = Extract<
  ItemPermissionFlagType,
  `workflow.${string}`
>;
