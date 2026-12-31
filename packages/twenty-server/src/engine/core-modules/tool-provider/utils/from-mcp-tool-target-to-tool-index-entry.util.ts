import {
  isDestructiveMcpServerTool,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  ToolCategory,
} from 'twenty-shared/ai';
import { type DestructiveCallPolicy } from 'src/engine/core-modules/tool-provider/types/destructive-call-policy.type';
import { type McpToolTarget } from 'src/engine/core-modules/tool-provider/types/mcp-tool-target.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';

const MCP_TOOL_ICON = 'IconSparkles';

const DESTRUCTIVE_CALL_NOTICES: Record<DestructiveCallPolicy, string> = {
  PROPOSE: `It may change data: it only runs once approved through ${PROPOSE_TOOL_CALL_TOOL_NAME}.`,
  REFUSE:
    'It may change data and this run cannot ask its reviewer: calling it is refused.',
  ALLOW: 'It may change data.',
};

export const fromMcpToolTargetToToolIndexEntry = ({
  name,
  mcpServer,
  tool,
  destructiveCallPolicy = 'PROPOSE',
}: McpToolTarget & {
  destructiveCallPolicy?: DestructiveCallPolicy;
}): ToolIndexEntry => ({
  name,
  label: tool.annotations?.title ?? tool.name,
  description: [
    tool.description ?? tool.name,
    `(MCP server: ${mcpServer.label})`,
    ...(isDestructiveMcpServerTool(tool)
      ? [DESTRUCTIVE_CALL_NOTICES[destructiveCallPolicy]]
      : []),
  ].join(' '),
  category: ToolCategory.MCP,
  executionRef: {
    kind: 'mcp_server_tool',
    mcpServerId: mcpServer.id,
    toolName: tool.name,
  },
  icon: MCP_TOOL_ICON,
  ...(tool.annotations?.readOnlyHint && { isReadOnly: true }),
  ...(isDestructiveMcpServerTool(tool) && { isDestructive: true }),
  // Calls a third-party server; MCP treats a missing openWorldHint as true
  ...(tool.annotations?.openWorldHint !== false && { isOpenWorld: true }),
});
