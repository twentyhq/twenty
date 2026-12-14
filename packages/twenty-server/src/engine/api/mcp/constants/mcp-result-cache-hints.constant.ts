import { type ServerOptions } from '@modelcontextprotocol/server';

import { MCP_PRIVATE_RESULT_CACHE_HINT } from 'src/engine/api/mcp/constants/mcp-private-result-cache-hint.constant';

export const MCP_RESULT_CACHE_HINTS = {
  'server/discover': MCP_PRIVATE_RESULT_CACHE_HINT,
  'tools/list': MCP_PRIVATE_RESULT_CACHE_HINT,
  'resources/list': MCP_PRIVATE_RESULT_CACHE_HINT,
  'resources/templates/list': MCP_PRIVATE_RESULT_CACHE_HINT,
  'resources/read': MCP_PRIVATE_RESULT_CACHE_HINT,
  'prompts/list': MCP_PRIVATE_RESULT_CACHE_HINT,
} as const satisfies ServerOptions['cacheHints'];
