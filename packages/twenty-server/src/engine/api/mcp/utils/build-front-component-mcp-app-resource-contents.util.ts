import { type TextResourceContents } from '@modelcontextprotocol/server';

import { MCP_APP_RESOURCE_MIME_TYPE } from 'src/engine/api/mcp/constants/mcp-app-resource-mime-type.constant';
import { type McpAppResourceMeta } from 'src/engine/api/mcp/types/mcp-app-resource-meta.type';
import { type FrontComponentMcpAppDocument } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-document.type';

export const buildFrontComponentMcpAppResourceContents = ({
  uri,
  html,
  connectDomains,
  resourceDomains,
}: FrontComponentMcpAppDocument): TextResourceContents => ({
  uri,
  mimeType: MCP_APP_RESOURCE_MIME_TYPE,
  text: html,
  _meta: {
    ui: {
      csp: { connectDomains, resourceDomains },
      // Front components can call copyToClipboard
      permissions: { clipboardWrite: {} },
      prefersBorder: true,
    },
  } satisfies McpAppResourceMeta,
});
