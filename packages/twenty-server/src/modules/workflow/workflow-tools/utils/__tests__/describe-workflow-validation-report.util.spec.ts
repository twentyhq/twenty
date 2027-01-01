import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { buildWorkflowValidationReport } from 'src/modules/workflow/workflow-tools/utils/build-workflow-validation-report.util';
import { describeWorkflowValidationReport } from 'src/modules/workflow/workflow-tools/utils/describe-workflow-validation-report.util';

const BLOCKING_ISSUE: WorkflowValidationIssue = {
  severity: 'error',
  code: 'NO_STEPS',
  message: 'The workflow has no steps.',
};

const NON_BLOCKING_ISSUE: WorkflowValidationIssue = {
  severity: 'error',
  code: 'UNREACHABLE_STEP',
  message: 'Step "Orphan" is not reachable from the trigger.',
};

const describeIssues = (issues: WorkflowValidationIssue[]): string =>
  describeWorkflowValidationReport(buildWorkflowValidationReport(issues));

describe('describeWorkflowValidationReport', () => {
  it('says a clean workflow can be activated', () => {
    expect(describeIssues([])).toBe('It can be activated.');
  });

  it('asks to fix blocking issues before activating', () => {
    expect(describeIssues([BLOCKING_ISSUE])).toBe(
      'It has 1 issue(s) to fix before it can be activated.',
    );
  });

  it('still says a workflow with only warnings can be activated', () => {
    const description = describeIssues([NON_BLOCKING_ISSUE]);

    expect(description).toContain('It can be activated.');
    expect(description).toContain('1 warning(s) do not block activation');
  });
});
