import { TOOL_NAME_ALIASES } from 'src/engine/core-modules/tool-provider/constants/tool-name-aliases.constant';

const TOOL_NAME_ALIAS_MAP = new Map(Object.entries(TOOL_NAME_ALIASES));

export const resolveToolNameAlias = (toolName: string): string =>
  TOOL_NAME_ALIAS_MAP.get(toolName) ?? toolName;
