import { type workflowIfElseActionSettingsSchema } from '@/workflow/schemas/if-else-action-settings-schema';
import { type workflowIteratorActionSettingsSchema } from '@/workflow/schemas/iterator-action-settings-schema';
import { type WORKFLOW_VALIDATION_ISSUE_BLOCKING_LEVEL_BY_CODE } from '@/workflow/validation/constants/workflow-validation-issue-blocking-level-by-code.constant';
import { type MessageDescriptor } from '@lingui/core';
import { type z } from 'zod';

export type IfElseStepInput = z.infer<
  typeof workflowIfElseActionSettingsSchema
>['input'];
export type IteratorStepInput = z.infer<
  typeof workflowIteratorActionSettingsSchema
>['input'];

export type WorkflowValidationSeverity = 'error' | 'warning';

export type WorkflowValidationIssueCode =
  keyof typeof WORKFLOW_VALIDATION_ISSUE_BLOCKING_LEVEL_BY_CODE;

export type WorkflowValidationIssue = {
  severity: WorkflowValidationSeverity;
  code: WorkflowValidationIssueCode;
  message: string;
  userFriendlyMessage?: MessageDescriptor;
  stepId?: string;
  path?: string;
  hint?: string;
  suggestions?: string[];
  availablePaths?: string[];
};

export type WorkflowValidationResult = {
  valid: boolean;
  errors: WorkflowValidationIssue[];
  warnings: WorkflowValidationIssue[];
};

export type ValidatableWorkflowStep = {
  id: string;
  name?: string;
  type: string;
  valid?: boolean;
  nextStepIds?: string[] | null;
  settings?: {
    input?: unknown;
    outputSchema?: unknown;
  } | null;
};

export type ValidatableWorkflowTrigger = {
  type?: string;
  name?: string;
  settings?: {
    input?: unknown;
    outputSchema?: unknown;
    eventName?: unknown;
    filter?: unknown;
  } | null;
  nextStepIds?: string[] | null;
};

export type ValidatableWorkflow = {
  trigger: ValidatableWorkflowTrigger | null | undefined;
  steps: ValidatableWorkflowStep[] | null | undefined;
};
