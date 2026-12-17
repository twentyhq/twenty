import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const buildWorkflowRunNotFoundOutput = (
  workflowRunId: string,
): ToolOutput => ({
  success: false,
  error: 'Workflow run not found',
  message: `Workflow run ${workflowRunId} not found`,
});
