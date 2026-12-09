import { type McpServerDTO } from 'src/engine/metadata-modules/mcp-server/dtos/mcp-server.dto';

export const toMcpServerToolResult = ({
  id,
  name,
  label,
  url,
  isActive,
  signInScope,
  tools,
  toolsSyncedAt,
  toolsSyncError,
}: McpServerDTO) => ({
  id,
  name,
  label,
  url,
  isActive,
  signInScope,
  toolNames: tools.map((tool) => tool.name),
  toolsSyncedAt,
  toolsSyncError,
});
