import { isNonEmptyString } from '@sniptt/guards';
import { isValidUuid } from 'twenty-shared/utils';

import { FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-resource-uri-prefix.constant';

export const parseFrontComponentMcpAppResourceUri = (
  uri: string,
): { frontComponentId: string; documentChecksum: string } | null => {
  if (!uri.startsWith(FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX)) {
    return null;
  }

  const [frontComponentId, documentChecksum, ...extraSegments] = uri
    .slice(FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX.length)
    .split('/');

  if (
    !isValidUuid(frontComponentId) ||
    !isNonEmptyString(documentChecksum) ||
    extraSegments.length > 0
  ) {
    return null;
  }

  return { frontComponentId, documentChecksum };
};
