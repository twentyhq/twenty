import { type McpToolAnnotations } from 'src/engine/api/mcp/types/mcp-tool-annotations.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';

// Only overwrite/delete tools are destructive: directory reviews require it, and flagging every write would prompt on each call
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
