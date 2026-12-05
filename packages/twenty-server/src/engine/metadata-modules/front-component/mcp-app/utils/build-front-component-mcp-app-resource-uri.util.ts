import { FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-resource-uri-prefix.constant';

export const buildFrontComponentMcpAppResourceUri = ({
  frontComponentId,
  documentChecksum,
}: {
  frontComponentId: string;
  documentChecksum: string;
}): string =>
  `${FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX}${frontComponentId}/${documentChecksum}`;
