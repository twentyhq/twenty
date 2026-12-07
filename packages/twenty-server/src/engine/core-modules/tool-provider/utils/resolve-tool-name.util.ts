import { isNonEmptyString, isObject } from '@sniptt/guards';

import {
  EXECUTE_TOOL_TOOL_NAME,
  type ExecuteToolInput,
} from 'src/engine/core-modules/tool-provider/tools/execute-tool.tool';

const hasExecuteToolName = (
  input: unknown,
): input is Pick<ExecuteToolInput, 'toolName'> =>
  isObject(input) && 'toolName' in input && isNonEmptyString(input.toolName);

const findExecuteToolName = (input: unknown): string | undefined => {
  if (hasExecuteToolName(input)) {
    return input.toolName;
  }

  if (
    isObject(input) &&
    'arguments' in input &&
    hasExecuteToolName(input.arguments)
  ) {
    return input.arguments.toolName;
  }

  return undefined;
};

export const resolveToolName = (part: {
  toolName: string;
  input?: unknown;
}): string => {
  if (part.toolName !== EXECUTE_TOOL_TOOL_NAME) {
    return part.toolName;
  }

  return findExecuteToolName(part.input) ?? `${EXECUTE_TOOL_TOOL_NAME}:unknown`;
};
