import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { TOOL_NAME_ALIASES } from 'src/engine/core-modules/tool-provider/constants/tool-name-aliases.constant';
import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

const TOOL_NAME_ALIAS_MAP = new Map(Object.entries(TOOL_NAME_ALIASES));

export const resolveToolNameAlias = (toolName: string): string => {
  const alias = TOOL_NAME_ALIAS_MAP.get(toolName);

  if (!isDefined(alias)) {
    return toolName;
  }

  return isString(alias) ? alias : alias.toolName;
};

// Also reshapes the arguments of old tools whose replacement takes a different shape
export const resolveToolCallAlias = ({
  toolName,
  toolArguments,
}: {
  toolName: string;
  toolArguments: ToolArguments;
}): { toolName: string; toolArguments: ToolArguments } => {
  const alias = TOOL_NAME_ALIAS_MAP.get(toolName);

  if (!isDefined(alias)) {
    return { toolName, toolArguments };
  }

  return isString(alias)
    ? { toolName: alias, toolArguments }
    : {
        toolName: alias.toolName,
        toolArguments: alias.toToolArguments(toolArguments),
      };
};
