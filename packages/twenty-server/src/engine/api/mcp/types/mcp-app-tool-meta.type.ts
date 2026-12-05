import { MCP_APP_LEGACY_RESOURCE_URI_META_KEY } from 'src/engine/api/mcp/constants/mcp-app-legacy-resource-uri-meta-key.constant';

export type McpAppToolVisibility = 'model' | 'app';

export type McpAppToolMeta = {
  ui: {
    resourceUri?: string;
    visibility?: McpAppToolVisibility[];
  };
  [MCP_APP_LEGACY_RESOURCE_URI_META_KEY]?: string;
};
