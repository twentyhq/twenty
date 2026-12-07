import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

export type WorkflowVersionActivationIssues = {
  blockingIssues: WorkflowValidationIssue[];
  unresolvedVariableIssues: WorkflowValidationIssue[];
};
