import { isNonEmptyString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

export const unwrapToolCall = ({
  toolName,
  input,
}: {
  toolName: string;
  input: unknown;
}): { toolName: string; input: unknown } => {
  if (
    toolName !== 'execute_tool' ||
    !isPlainObject(input) ||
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
