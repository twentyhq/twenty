import { resolveApplicationCategories } from 'twenty-shared/application';

import bundledMcpServers from 'src/engine/core-modules/application/application-bundled/mcp-servers/bundled-mcp-servers.json';
import { type BundledMcpServer } from 'src/engine/core-modules/application/application-bundled/mcp-servers/types/bundled-mcp-server.type';

export const BUNDLED_MCP_SERVERS: BundledMcpServer[] = bundledMcpServers.map(
  (bundledMcpServer) => ({
    ...bundledMcpServer,
    categories: resolveApplicationCategories(bundledMcpServer),
  }),
);
