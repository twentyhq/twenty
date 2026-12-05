import { isValidUuid } from 'twenty-shared/utils';

import { FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-resource-uri-prefix.constant';

export const parseFrontComponentMcpAppResourceUri = (
  uri: string,
): { frontComponentId: string } | null => {
  if (!uri.startsWith(FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX)) {
    return null;
  }

  const frontComponentId = uri.slice(
    FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX.length,
  );

  return isValidUuid(frontComponentId) ? { frontComponentId } : null;
};
