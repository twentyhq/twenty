import { type WorkflowValidationReport } from 'src/modules/workflow/workflow-tools/utils/build-workflow-validation-report.util';

export const describeWorkflowValidationReport = ({
  issues,
  warnings,
}: WorkflowValidationReport): string => {
  const activability =
    issues.length === 0
      ? 'It can be activated.'
      : `It has ${issues.length} issue(s) to fix before it can be activated.`;

  return warnings.length === 0
    ? activability
    : `${activability} ${warnings.length} warning(s) do not block activation: fix those that are not intended.`;
};
