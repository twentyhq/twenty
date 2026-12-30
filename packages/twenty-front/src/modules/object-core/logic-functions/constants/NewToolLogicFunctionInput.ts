import { DEFAULT_TOOL_INPUT_SCHEMA } from 'twenty-shared/logic-function';

import { type CreateLogicFunctionFromSourceInput } from '~/generated-metadata/graphql';

export const NEW_TOOL_LOGIC_FUNCTION_INPUT: CreateLogicFunctionFromSourceInput =
  {
    name: 'new-tool',
    toolTriggerSettings: { inputSchema: DEFAULT_TOOL_INPUT_SCHEMA },
  };
