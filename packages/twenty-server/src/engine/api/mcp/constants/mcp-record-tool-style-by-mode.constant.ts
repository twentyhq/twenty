import { type McpToolMode } from 'src/engine/api/mcp/types/mcp-tool-mode.type';
import { type RecordToolStyle } from 'src/engine/core-modules/tool-provider/types/record-tool-style.type';

export const MCP_RECORD_TOOL_STYLE_BY_MODE: Record<
  McpToolMode,
  RecordToolStyle
> = {
  generic: 'generic',
  direct: 'perObject',
  meta: 'perObject',
};
