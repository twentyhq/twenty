import { isDefined } from 'twenty-shared/utils';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type McpServerDTO } from 'src/engine/metadata-modules/mcp-server/dtos/mcp-server.dto';
import { toMcpServerToolResult } from 'src/engine/metadata-modules/mcp-server/tools/utils/to-mcp-server-tool-result.util';

type McpServerToolOutputSource = Pick<McpServerDTO, 'connectionProviderId'> &
  Parameters<typeof toMcpServerToolResult>[0];

const buildMessage = ({
  mcpServer,
  action,
}: {
  mcpServer: McpServerToolOutputSource;
  action: string;
}): string => {
  const subject = `${action} the MCP server "${mcpServer.label}"`;

  if (isDefined(mcpServer.toolsSyncError)) {
    return `${subject}, but its tools could not be synced: ${mcpServer.toolsSyncError}`;
  }

  if (
    isDefined(mcpServer.connectionProviderId) &&
    !isDefined(mcpServer.toolsSyncedAt)
  ) {
    return `${subject}. It requires signing in: its tools load once an account is connected from Settings`;
  }

  return `${subject} with ${mcpServer.tools.length} tool(s)`;
};

// A server saved with a failed sync is still saved, so the call succeeds and the message carries the sync error
export const buildMcpServerToolOutput = ({
  mcpServer,
  action,
}: {
  mcpServer: McpServerToolOutputSource;
  action: string;
}): ToolOutput => ({
  success: true,
  message: buildMessage({ mcpServer, action }),
  result: toMcpServerToolResult(mcpServer),
});
