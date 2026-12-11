import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { TOOL_NAME_ALIAS_MAP } from 'src/engine/core-modules/tool-provider/constants/tool-name-alias-map.constant';

export const resolveToolNameAlias = (toolName: string): string => {
  const alias = TOOL_NAME_ALIAS_MAP.get(toolName);

  if (!isDefined(alias)) {
    return toolName;
  }

  return isString(alias) ? alias : alias.toolName;
};
