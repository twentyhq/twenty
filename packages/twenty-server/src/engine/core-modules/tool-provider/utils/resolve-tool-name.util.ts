import {
  EXECUTE_TOOL_TOOL_NAME,
  unwrapNestedExecuteToolInput,
} from 'src/engine/core-modules/tool-provider/tools/execute-tool.tool';

export const resolveToolName = (part: {
  toolName: string;
  input?: unknown;
}): string => {
  if (part.toolName !== EXECUTE_TOOL_TOOL_NAME) {
    return part.toolName;
  }

  return (
    unwrapNestedExecuteToolInput(part.input).toolName ??
    `${EXECUTE_TOOL_TOOL_NAME}:unknown`
  );
};
