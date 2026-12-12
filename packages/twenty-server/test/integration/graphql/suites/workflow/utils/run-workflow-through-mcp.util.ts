import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export type RunWorkflowToolOutput = ToolOutput<{
  workflowRunId: string;
}>;

export const runWorkflowThroughMcp = async ({
  coreWorkflowVersionId,
  payload,
  token,
}: {
  coreWorkflowVersionId: string;
  payload?: object;
  token: string;
}): Promise<RunWorkflowToolOutput> =>
  executeToolThroughMcp({
    toolName: 'run_workflow',
    toolArguments: { coreWorkflowVersionId, payload },
    token,
  });
