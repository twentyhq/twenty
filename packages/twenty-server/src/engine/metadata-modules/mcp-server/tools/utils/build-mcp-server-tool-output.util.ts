import { isDefined } from 'twenty-shared/utils';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type McpServerDTO } from 'src/engine/metadata-modules/mcp-server/dtos/mcp-server.dto';
import { toMcpServerToolResult } from 'src/engine/metadata-modules/mcp-server/tools/utils/to-mcp-server-tool-result.util';

// A server saved with a failed sync is still saved, so the call succeeds and the message carries the sync error
export const buildMcpServerToolOutput = ({
  mcpServer,
  action,
}: {
  mcpServer: McpServerDTO;
  action: string;
}): ToolOutput => ({
  success: true,
  message: isDefined(mcpServer.toolsSyncError)
    ? `${action} the MCP server "${mcpServer.label}", but its tools could not be synced: ${mcpServer.toolsSyncError}`
    : `${action} the MCP server "${mcpServer.label}" with ${mcpServer.tools.length} tool(s)`,
  result: toMcpServerToolResult(mcpServer),
});
