import { WORKFLOW_VALIDATION_ISSUE_BLOCKING_LEVEL_BY_CODE } from '@/workflow/validation/constants/workflow-validation-issue-blocking-level-by-code.constant';
import { type WorkflowValidationIssue } from '@/workflow/validation/types/WorkflowValidation';

export const isWorkflowValidationIssueBlockingActivation = ({
  code,
}: Pick<WorkflowValidationIssue, 'code'>): boolean =>
  WORKFLOW_VALIDATION_ISSUE_BLOCKING_LEVEL_BY_CODE[code] !== 'NONE';
