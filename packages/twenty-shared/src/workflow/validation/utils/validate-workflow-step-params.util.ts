import { isNonEmptyString } from '@sniptt/guards';
import { workflowActionSchema } from '@/workflow/schemas/workflow-action-schema';
import { workflowTriggerSchema } from '@/workflow/schemas/workflow-trigger-schema';
import { isDefined } from '@/utils';
import { parseJson } from '@/utils/parseJson';
import { parseEmailDocument } from '@/utils/tiptap/parse-email-document';
import { WorkflowActionType } from '@/workflow/types/WorkflowActionType';
import { getStepFilterStructureIssues } from '@/workflow/utils/getStepFilterStructureIssues';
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

const getTriggerFilterStructureMessages = (
  trigger: z.infer<typeof workflowTriggerSchema>,
): string[] => {
  if (trigger.type !== 'DATABASE_EVENT' && trigger.type !== 'APP_EVENT') {
    return [];
  }

  if (!isDefined(trigger.settings.filter)) {
    return [];
  }

  return getStepFilterStructureIssues(trigger.settings.filter).map(
    ({ path, message }) =>
      `${formatZodPath(['settings', 'filter', ...path])}: ${message}`,
  );
};

export const validateWorkflowStepParams = ({
  trigger,
  steps,
}: ValidatableWorkflow): WorkflowValidationIssue[] => {
  const issues: WorkflowValidationIssue[] = [];

  if (isDefined(trigger)) {
    const triggerResult = workflowTriggerSchema.safeParse(trigger);

    const triggerMessages = triggerResult.success
      ? getTriggerFilterStructureMessages(triggerResult.data)
      : formatZodIssues(triggerResult.error);

    for (const message of triggerMessages) {
      issues.push({
        severity: 'error',
        code: 'INVALID_TRIGGER_PARAMS',
        message: `Trigger configuration is invalid - ${message}`,
      });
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
