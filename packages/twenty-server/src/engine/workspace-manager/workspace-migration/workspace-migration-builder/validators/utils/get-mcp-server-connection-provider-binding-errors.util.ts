import { msg, t } from '@lingui/core/macro';
import { checkResourceAllowed } from '@modelcontextprotocol/client';
import { getUrlSafely, isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { McpServerExceptionCode } from 'src/engine/metadata-modules/mcp-server/mcp-server.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatMcpServer } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-mcp-server.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

const isUrlServedByResource = ({
  url,
  resourceUrl,
}: {
  url: string;
  resourceUrl: string;
}): boolean => {
  const requestedResource = getUrlSafely(url);
  const configuredResource = getUrlSafely(resourceUrl);

  return (
    isDefined(requestedResource) &&
    isDefined(configuredResource) &&
    checkResourceAllowed({ requestedResource, configuredResource })
  );
};

// Tokens minted for the provider's resource must not be sent to another host.
export const getMcpServerConnectionProviderBindingErrors = ({
  binding: { url, connectionProviderUniversalIdentifier },
  flatConnectionProviderMaps,
}: {
  binding: Pick<
    UniversalFlatMcpServer,
    'url' | 'connectionProviderUniversalIdentifier'
  >;
  flatConnectionProviderMaps: MetadataUniversalFlatEntityMaps<'connectionProvider'>;
}): FlatEntityValidationError<McpServerExceptionCode>[] => {
  if (!isDefined(connectionProviderUniversalIdentifier)) {
    return [];
  }

  const resourceUrl = findFlatEntityByUniversalIdentifier({
    universalIdentifier: connectionProviderUniversalIdentifier,
    flatEntityMaps: flatConnectionProviderMaps,
  })?.oauthDiscoveryConfig?.resourceUrl;

  if (!isDefined(resourceUrl) || isUrlServedByResource({ url, resourceUrl })) {
    return [];
  }

  return [
    {
      code: McpServerExceptionCode.MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER,
      message: t`The MCP server URL is not served by the connection provider resource URL`,
      userFriendlyMessage: msg`The MCP server URL must match the connection provider resource URL`,
    },
  ];
};
