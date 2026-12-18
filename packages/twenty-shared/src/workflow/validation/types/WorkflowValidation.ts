import { type workflowIfElseActionSettingsSchema } from '@/workflow/schemas/if-else-action-settings-schema';
import { type workflowIteratorActionSettingsSchema } from '@/workflow/schemas/iterator-action-settings-schema';
import { type z } from 'zod';

export type IfElseStepInput = z.infer<
  typeof workflowIfElseActionSettingsSchema
>['input'];
export type IteratorStepInput = z.infer<
  typeof workflowIteratorActionSettingsSchema
>['input'];

export type WorkflowValidationSeverity = 'error' | 'warning';

export type WorkflowValidationIssueCode =
  | 'MISSING_TRIGGER'
  | 'MISSING_TRIGGER_TYPE'
  | 'NO_STEPS'
  | 'TRIGGER_HAS_NO_NEXT_STEP'
  | 'DUPLICATE_STEP_ID'
  | 'DANGLING_REFERENCE'
  | 'UNREACHABLE_STEP'
  | 'INVALID_TRIGGER_PARAMS'
  | 'INVALID_STEP_PARAMS'
  | 'INVALID_RICH_TEXT_FIELD'
  | 'OBJECT_NOT_FOUND'
  | 'INCOMPLETE_PICK_RECORD_CONFIG'
  | 'UPDATE_RECORD_MISSING_FIELDS_TO_UPDATE'
  | 'INVALID_RECORD_FILTER_VALUE'
  | 'INVALID_RECORD_FILTER_FIELD'
  | 'RECORD_FILTER_OPERAND_NOT_SUPPORTED'
  | 'IF_ELSE_INSUFFICIENT_BRANCHES'
  | 'IF_ELSE_BRANCH_HAS_NO_NEXT_STEP'
  | 'ITERATOR_MISSING_LOOP_BODY'
  | 'WORKFLOW_CYCLE'
  | 'ITERATOR_MISSING_RETURN'
  | 'VARIABLE_INVALID_PATH'
  | 'VARIABLE_UNKNOWN_STEP'
  | 'VARIABLE_NOT_UPSTREAM'
  | 'VARIABLE_MISSING_OUTPUT_SCHEMA'
  | 'VARIABLE_PATH_NOT_FOUND'
  | 'AI_AGENT_MISSING_PROMPT'
  | 'AI_AGENT_CONFLICTING_CONFIG'
  | 'AI_AGENT_MISSING_OUTPUT_VARIABLE'
  | 'CONVERSATION_MISSING_KEY'
  | 'CLASSIFY_MISSING_STATE'
  | 'CLASSIFY_INCOMPLETE_QUESTION'
  | 'STEP_FILTER_NOT_A_VARIABLE'
  | 'CODE_STEP_COMPILATION_FAILED'
  | 'STEP_FILTER_SUB_FIELD_NOT_IN_VARIABLE'
  | 'STEP_FILTER_OPERAND_NOT_SUPPORTED';

export type WorkflowValidationIssue = {
  severity: WorkflowValidationSeverity;
  code: WorkflowValidationIssueCode;
  message: string;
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
