import { type McpToolAnnotations } from 'src/engine/api/mcp/types/mcp-tool-annotations.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';

// Destructive = overwrites or deletes data, or has an effect outside Twenty that cannot be undone (an email sent). Flagging every write would prompt on each call
export const getMcpToolAnnotations = ({
  isReadOnly = false,
  isDestructive = false,
  isOpenWorld = false,
}: Pick<
  ToolIndexEntry,
  'isReadOnly' | 'isDestructive' | 'isOpenWorld'
>): McpToolAnnotations => ({
  readOnlyHint: isReadOnly,
  openWorldHint: isOpenWorld,
  destructiveHint: !isReadOnly && isDestructive,
});
