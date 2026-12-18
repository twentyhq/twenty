import { isDefined } from 'twenty-shared/utils';
import {
  validateWorkflowStructure,
  workflowActionSchema,
  workflowTriggerSchema,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { WORKFLOW_STEP_RULES_BY_TYPE } from 'src/modules/workflow/workflow-builder/workflow-validation/constants/workflow-step-rules-by-type.constant';
import { WORKFLOW_TRIGGER_RULES_BY_TYPE } from 'src/modules/workflow/workflow-builder/workflow-validation/constants/workflow-trigger-rules-by-type.constant';
import { type WorkflowStepRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-step-rule.type';
import { type WorkflowTriggerRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-trigger-rule.type';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { getWorkflowRecordStepMetadataIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-record-step-metadata-issues.util';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const getTriggerRules = (trigger: WorkflowTrigger): WorkflowTriggerRule[] =>
  workflowTriggerSchema.safeParse(trigger).success
    ? (WORKFLOW_TRIGGER_RULES_BY_TYPE[trigger.type] as WorkflowTriggerRule[])
    : [];

const getStepRules = (step: WorkflowAction): WorkflowStepRule[] =>
  workflowActionSchema.safeParse(step).success
    ? (WORKFLOW_STEP_RULES_BY_TYPE[step.type] as WorkflowStepRule[])
    : [];

export const validateWorkflowContent = async ({
  trigger,
  steps,
  context,
}: {
  trigger: WorkflowTrigger | null | undefined;
  steps: WorkflowAction[];
  context: WorkflowValidationContext;
}): Promise<WorkflowValidationIssue[]> => {
  const { errors, warnings } = validateWorkflowStructure({ trigger, steps });

  const triggerIssues = isDefined(trigger)
    ? getTriggerRules(trigger).flatMap((rule) => rule({ trigger, ...context }))
    : [];

  const stepIssues = await Promise.all(
    steps.flatMap((step) =>
      getStepRules(step).map((rule) => rule({ step, ...context })),
    ),
  );

  return [
    ...errors,
    ...warnings,
    ...triggerIssues,
    ...stepIssues.flat(),
    ...getWorkflowRecordStepMetadataIssues({
      steps,
      flatObjectMetadataMaps: context.flatObjectMetadataMaps,
      flatFieldMetadataMaps: context.flatFieldMetadataMaps,
      objectIdByNameSingular: context.objectIdByNameSingular,
    }),
  ];
};
