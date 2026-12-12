import { EXECUTE_TOOL_TOOL_NAME } from 'twenty-shared/ai';

import { unwrapNestedExecuteToolInput } from 'src/engine/core-modules/tool-provider/tools/execute-tool.tool';

// MCP hosts ask the user before a destructiveHint call, so the call itself carries their approval
export const getMcpApprovedToolName = ({
  toolName,
  toolArguments,
}: {
  toolName: string;
  toolArguments?: Record<string, unknown>;
}): string =>
  toolName === EXECUTE_TOOL_TOOL_NAME
    ? (unwrapNestedExecuteToolInput(toolArguments).toolName ?? toolName)
    : toolName;
