import { isDefined } from 'twenty-shared/utils';
import {
  validateWorkflowStructure,
  workflowActionSchema,
  workflowTriggerSchema,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { WORKFLOW_STEP_VALIDATION_BY_TYPE } from 'src/modules/workflow/workflow-builder/workflow-validation/constants/workflow-step-validation-by-type.constant';
import { WORKFLOW_TRIGGER_RULES_BY_TYPE } from 'src/modules/workflow/workflow-builder/workflow-validation/constants/workflow-trigger-rules-by-type.constant';
import { type WorkflowSettingDeclaration } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-declaration.type';
import { type WorkflowStepRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-step-rule.type';
import { type WorkflowTriggerRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-trigger-rule.type';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { getWorkflowRecordStepMetadataIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-record-step-metadata-issues.util';
import { getWorkflowStepSettingIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-step-setting-issues.util';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const getTriggerRules = (trigger: WorkflowTrigger): WorkflowTriggerRule[] =>
  workflowTriggerSchema.safeParse(trigger).success
    ? (WORKFLOW_TRIGGER_RULES_BY_TYPE[trigger.type] as WorkflowTriggerRule[])
    : [];

const getStepIssues = async (
  step: WorkflowAction,
  context: WorkflowValidationContext,
): Promise<WorkflowValidationIssue[]> => {
  if (!workflowActionSchema.safeParse(step).success) {
    return [];
  }

  const { settings, rules } = WORKFLOW_STEP_VALIDATION_BY_TYPE[step.type];
  const declarations: WorkflowSettingDeclaration[] = settings;

  const ruleIssues = await Promise.all(
    (rules as WorkflowStepRule[]).map((rule) => rule({ step, ...context })),
  );

  return [
    ...getWorkflowStepSettingIssues({ step, declarations, context }),
    ...ruleIssues.flat(),
  ];
};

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
    steps.map((step) => getStepIssues(step, context)),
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
