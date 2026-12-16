import {
  isStandaloneVariableString,
  type WorkflowEmailFiles,
} from 'twenty-shared/workflow';

export const getWorkflowFilesInputValue = (
  inputValue: unknown,
): WorkflowEmailFiles => {
  if (Array.isArray(inputValue)) {
    return inputValue;
  }

  if (isStandaloneVariableString(inputValue)) {
    return [inputValue];
  }

  return [];
};
