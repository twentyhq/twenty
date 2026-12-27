import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkflowVersionValidationException } from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { buildWorkflowValidationReport } from 'src/modules/workflow/workflow-tools/utils/build-workflow-validation-report.util';

export const buildWorkflowToolFailureOutput = ({
  error,
  messagePrefix,
}: {
  error: Error;
  messagePrefix: string;
}): ToolOutput => ({
  success: false,
  error: error.message,
  message: `${messagePrefix}: ${error.message}`,
  ...(error instanceof WorkflowVersionValidationException
    ? { result: buildWorkflowValidationReport(error.issues) }
    : {}),
});
