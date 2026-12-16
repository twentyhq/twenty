import { TOOL_NAME_ALIASES } from 'src/engine/core-modules/tool-provider/constants/tool-name-aliases.constant';

// A Map so that inherited object keys such as "toString" never resolve
export const TOOL_NAME_ALIAS_MAP = new Map(Object.entries(TOOL_NAME_ALIASES));
