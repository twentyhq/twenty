import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export type WorkflowStepRule<TStep extends WorkflowAction = WorkflowAction> = (
  args: { step: TStep } & WorkflowValidationContext,
) => WorkflowValidationIssue[] | Promise<WorkflowValidationIssue[]>;
