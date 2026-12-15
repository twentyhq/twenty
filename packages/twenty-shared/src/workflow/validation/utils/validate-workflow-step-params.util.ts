import { isNonEmptyString } from '@sniptt/guards';
import { workflowActionSchema } from '@/workflow/schemas/workflow-action-schema';
import { workflowTriggerSchema } from '@/workflow/schemas/workflow-trigger-schema';
import { isDefined } from '@/utils';
import { parseJson } from '@/utils/parseJson';
import { parseEmailDocument } from '@/utils/tiptap/parse-email-document';
import { WorkflowActionType } from '@/workflow/types/WorkflowActionType';
import { isStandaloneVariableString } from '@/workflow/utils/isStandaloneVariableString';
import {
  type ValidatableWorkflow,
  type WorkflowValidationIssue,
} from '@/workflow/validation/types/WorkflowValidation';
import { type z } from 'zod';

const formatZodPath = (path: PropertyKey[]): string =>
  path.map((segment) => String(segment)).join('.');

const formatZodIssue = (issue: z.ZodIssue): string => {
  const path = formatZodPath(issue.path);
  const base = path.length > 0 ? `${path}: ${issue.message}` : issue.message;

  if (issue.code === 'invalid_type' && path.length > 0) {
    return `${base}. Ensure the field "${path}" exists at the correct nesting level in the step object (not inside "input").`;
  }

  return base;
};

const formatZodIssues = (zodError: z.ZodError): string[] =>
  zodError.issues.map(formatZodIssue);

// resolveInput reads a step output only from a lone {{ }} reference; anything else is compared as text
const findLiteralStepOutputKeys = (
  stepFilters: { stepOutputKey: string }[] | undefined,
): string[] =>
  (stepFilters ?? [])
    .map(({ stepOutputKey }) => stepOutputKey)
    .filter(
      (stepOutputKey) =>
        isNonEmptyString(stepOutputKey) &&
        !isStandaloneVariableString(stepOutputKey),
    );

const buildLiteralStepOutputKeyMessage = ({
  owner,
  stepOutputKey,
  variablePrefix,
}: {
  owner: string;
  stepOutputKey: string;
  variablePrefix: string;
}): string =>
  `${owner} has a condition on "${stepOutputKey}", which is compared as plain text and never matches: set stepOutputKey to a variable such as "{{${variablePrefix}.${stepOutputKey}}}".`;

export const validateWorkflowStepParams = ({
  trigger,
  steps,
}: ValidatableWorkflow): WorkflowValidationIssue[] => {
  const issues: WorkflowValidationIssue[] = [];

  if (isDefined(trigger)) {
    const triggerResult = workflowTriggerSchema.safeParse(trigger);

    if (!triggerResult.success) {
      for (const message of formatZodIssues(triggerResult.error)) {
        issues.push({
          severity: 'error',
          code: 'INVALID_TRIGGER_PARAMS',
          message: `Trigger configuration is invalid - ${message}`,
        });
      }
    } else if (
      triggerResult.data.type === 'DATABASE_EVENT' ||
      triggerResult.data.type === 'APP_EVENT'
    ) {
      for (const stepOutputKey of findLiteralStepOutputKeys(
        triggerResult.data.settings.filter?.stepFilters,
      )) {
        issues.push({
          severity: 'error',
          code: 'STEP_FILTER_NOT_A_VARIABLE',
          message: buildLiteralStepOutputKeyMessage({
            owner: 'The trigger',
            stepOutputKey,
            variablePrefix: 'trigger',
          }),
        });
      }
    }
  }

  for (const step of steps ?? []) {
    const stepResult = workflowActionSchema.safeParse(step);

    if (!stepResult.success) {
      for (const message of formatZodIssues(stepResult.error)) {
        issues.push({
          severity: 'error',
          code: 'INVALID_STEP_PARAMS',
          message: `Step "${step.name ?? step.id}" configuration is invalid - ${message}`,
          stepId: step.id,
        });
      }

      continue;
    }

    const parsedStep = stepResult.data;

    if (
      (parsedStep.type === WorkflowActionType.SEND_EMAIL ||
        parsedStep.type === WorkflowActionType.DRAFT_EMAIL) &&
      // blank bodies run as empty documents until the 2-59 backfill reaches them
      isNonEmptyString(parsedStep.settings.input.body?.trim()) &&
      !parseEmailDocument(parseJson<unknown>(parsedStep.settings.input.body))
        .success
    ) {
      issues.push({
        severity: 'error',
        code: 'INVALID_STEP_PARAMS',
        message: `Step "${step.name ?? step.id}" configuration is invalid - settings.input.body: must be a serialized email document ({"type":"doc","content":[...]}), not HTML or plain text`,
        stepId: step.id,
      });
    }

    if (
      parsedStep.type === WorkflowActionType.IF_ELSE ||
      parsedStep.type === WorkflowActionType.FILTER
    ) {
      for (const stepOutputKey of findLiteralStepOutputKeys(
        parsedStep.settings.input.stepFilters,
      )) {
        issues.push({
          severity: 'error',
          code: 'STEP_FILTER_NOT_A_VARIABLE',
          message: buildLiteralStepOutputKeyMessage({
            owner: `Step "${step.name ?? step.id}"`,
            stepOutputKey,
            variablePrefix: 'stepId',
          }),
          stepId: step.id,
        });
      }
    }

    if (
      parsedStep.type === WorkflowActionType.UPDATE_RECORD &&
      parsedStep.settings.input.fieldsToUpdate.length === 0
    ) {
      issues.push({
        severity: 'error',
        code: 'UPDATE_RECORD_MISSING_FIELDS_TO_UPDATE',
        message: `Step "${step.name ?? step.id}" has no field to update: list the fields to write in settings.input.fieldsToUpdate, with their values in objectRecord.`,
        stepId: step.id,
      });
    }
  }

  return issues;
};
