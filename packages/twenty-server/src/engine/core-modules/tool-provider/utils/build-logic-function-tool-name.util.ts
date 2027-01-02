export const LOGIC_FUNCTION_TOOL_NAME_PREFIX = 'app_';

export const buildLogicFunctionToolName = (functionName: string): string =>
  `${LOGIC_FUNCTION_TOOL_NAME_PREFIX}${functionName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')}`;
