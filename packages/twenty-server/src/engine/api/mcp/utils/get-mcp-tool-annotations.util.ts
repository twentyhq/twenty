import { type McpToolAnnotations } from 'src/engine/api/mcp/types/mcp-tool-annotations.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';

// Writes are not flagged destructive, or clients would prompt on every call (roles gate them anyway);
// directory reviews (ChatGPT) require it on overwrite and delete tools, even undoable ones
export const getMcpToolAnnotations = ({
  isReadOnly = false,
  isDestructive = false,
  isOpenWorld = false,
}: Pick<
  ToolIndexEntry,
  'isReadOnly' | 'isDestructive' | 'isOpenWorld'
>): McpToolAnnotations => ({
  readOnlyHint: isReadOnly,
  openWorldHint: !isReadOnly || isOpenWorld,
  destructiveHint: !isReadOnly && isDestructive,
});
