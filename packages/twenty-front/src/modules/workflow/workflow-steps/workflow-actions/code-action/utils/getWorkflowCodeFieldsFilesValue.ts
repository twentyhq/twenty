import {
  isStandaloneVariableString,
  type WorkflowEmailFiles,
  workflowEmailFilesSchema,
} from 'twenty-shared/workflow';

// A files input can hold a bare variable, which runs fine: show it rather than an empty field
export const getWorkflowCodeFieldsFilesValue = (
  inputValue: unknown,
): WorkflowEmailFiles =>
  workflowEmailFilesSchema.safeParse(
    isStandaloneVariableString(inputValue) ? [inputValue] : inputValue,
  ).data ?? [];
