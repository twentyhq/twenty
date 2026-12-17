import {
  isWorkflowValidationIssueBlockingActivation,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

type WorkflowValidationReportEntry = Omit<WorkflowValidationIssue, 'severity'>;

export type WorkflowValidationReport = {
  issues: WorkflowValidationReportEntry[];
  warnings: WorkflowValidationReportEntry[];
};

const toReportEntry = ({
  code,
  message,
  stepId,
  path,
  hint,
  suggestions,
  availablePaths,
}: WorkflowValidationIssue): WorkflowValidationReportEntry => ({
  code,
  message,
  stepId,
  path,
  hint,
  suggestions,
  availablePaths,
});

export const buildWorkflowValidationReport = (
  validationIssues: WorkflowValidationIssue[],
): WorkflowValidationReport => ({
  issues: validationIssues
    .filter(isWorkflowValidationIssueBlockingActivation)
    .map(toReportEntry),
  warnings: validationIssues
    .filter((issue) => !isWorkflowValidationIssueBlockingActivation(issue))
    .map(toReportEntry),
});
