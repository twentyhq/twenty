import { type ToolSet } from 'ai';

import { type McpAppToolMeta } from 'src/engine/api/mcp/types/mcp-app-tool-meta.type';
import { type McpToolAnnotations } from 'src/engine/api/mcp/types/mcp-tool-annotations.type';

export type McpAnnotatedTool = ToolSet[string] & {
  annotations: McpToolAnnotations;
  _meta?: McpAppToolMeta;
};
