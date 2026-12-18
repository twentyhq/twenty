import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export type WorkflowSettingRuleArgs = {
  step: Pick<WorkflowAction, 'id' | 'name'>;
  path: string;
  value: unknown;
} & WorkflowValidationContext;

export type WorkflowSettingRule = (
  args: WorkflowSettingRuleArgs,
) => WorkflowValidationIssue[];
