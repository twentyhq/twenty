import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { TOOL_NAME_ALIAS_MAP } from 'src/engine/core-modules/tool-provider/constants/tool-name-alias-map.constant';
import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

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
