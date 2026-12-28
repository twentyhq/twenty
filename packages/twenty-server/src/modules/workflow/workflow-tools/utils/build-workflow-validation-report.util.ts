import {
  isWorkflowValidationIssueBlockingActivation,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

type WorkflowValidationReportEntry = Omit<
  WorkflowValidationIssue,
  'severity' | 'userFriendlyMessage'
>;

export type WorkflowValidationReport = {
  issues: WorkflowValidationReportEntry[];
  warnings: WorkflowValidationReportEntry[];
};

const toReportEntry = ({
  severity: _severity,
  userFriendlyMessage: _userFriendlyMessage,
  ...entry
}: WorkflowValidationIssue): WorkflowValidationReportEntry => entry;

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
