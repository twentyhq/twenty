import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export type WorkflowTriggerRule<
  TTrigger extends WorkflowTrigger = WorkflowTrigger,
> = (
  args: { trigger: TTrigger } & WorkflowValidationContext,
) => WorkflowValidationIssue[];
