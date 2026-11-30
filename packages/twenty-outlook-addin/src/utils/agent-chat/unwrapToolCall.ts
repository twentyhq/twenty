import { isNonEmptyString, isObject } from '@sniptt/guards';

// execute_tool runs another tool by name: show that tool, not the wrapper
export const unwrapToolCall = ({
  toolName,
  input,
}: {
  toolName: string;
  input: unknown;
}): { toolName: string; input: unknown } => {
  if (
    toolName !== 'execute_tool' ||
    !isObject(input) ||
    !('toolName' in input) ||
    !isNonEmptyString(input.toolName)
  ) {
    return { toolName, input };
  }

  return {
    toolName: input.toolName,
    input: 'arguments' in input ? input.arguments : undefined,
  };
};
