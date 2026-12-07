import { type McpUiToolMeta } from '@modelcontextprotocol/ext-apps';
import { type RESOURCE_URI_META_KEY } from '@modelcontextprotocol/ext-apps/server';

// Hosts released before the ui object read the flat key, so both are set, as the SDK's registerAppTool does
export type McpAppToolMeta = {
  ui: McpUiToolMeta;
  [RESOURCE_URI_META_KEY]?: string;
};
