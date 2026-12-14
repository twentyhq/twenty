import { FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-resource-uri-prefix.constant';

// Stable across deploys, so tool definitions that point at it do not change with the component
export const buildFrontComponentMcpAppResourceUri = (
  frontComponentId: string,
): string =>
  `${FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX}${frontComponentId}`;
