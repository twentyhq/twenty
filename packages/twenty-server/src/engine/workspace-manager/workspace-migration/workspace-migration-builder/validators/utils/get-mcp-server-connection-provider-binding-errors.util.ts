import { msg, t } from '@lingui/core/macro';
import { checkResourceAllowed } from '@modelcontextprotocol/client';
import { getUrlSafely, isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { McpServerExceptionCode } from 'src/engine/metadata-modules/mcp-server/mcp-server.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatMcpServer } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-mcp-server.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

type McpServerConnectionBinding = Pick<
  UniversalFlatMcpServer,
  'url' | 'connectionProviderUniversalIdentifier'
>;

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

// Every member's token for the provider is sent to the server url, so the url must be the resource those tokens were minted for
export const getMcpServerConnectionProviderBindingErrors = ({
  existingBinding,
  nextBinding,
  flatConnectionProviderMaps,
}: {
  existingBinding: McpServerConnectionBinding | undefined;
  nextBinding: McpServerConnectionBinding;
  flatConnectionProviderMaps: MetadataUniversalFlatEntityMaps<'connectionProvider'>;
}): FlatEntityValidationError<McpServerExceptionCode>[] => {
  if (!isDefined(nextBinding.connectionProviderUniversalIdentifier)) {
    return [];
  }

  if (
    isDefined(existingBinding) &&
    existingBinding.connectionProviderUniversalIdentifier ===
      nextBinding.connectionProviderUniversalIdentifier
  ) {
    return existingBinding.url === nextBinding.url
      ? []
      : [
          {
            code: McpServerExceptionCode.MCP_SERVER_URL_CHANGE_WHILE_CONNECTED,
            message: t`Disconnect the MCP server before changing its URL`,
            userFriendlyMessage: msg`Disconnect the MCP server before changing its URL`,
          },
        ];
  }

  const nextFlatConnectionProvider = findFlatEntityByUniversalIdentifier({
    universalIdentifier: nextBinding.connectionProviderUniversalIdentifier,
    flatEntityMaps: flatConnectionProviderMaps,
  });

  if (!isDefined(nextFlatConnectionProvider)) {
    return [];
  }

  const resourceUrl =
    nextFlatConnectionProvider.oauthDiscoveryConfig?.resourceUrl;

  if (isDefined(resourceUrl)) {
    return isUrlServedByResource({ url: nextBinding.url, resourceUrl })
      ? []
      : [
          {
            code: McpServerExceptionCode.MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER,
            message: t`The MCP server URL is not served by the connection provider resource URL`,
            userFriendlyMessage: msg`The MCP server URL must match the connection provider resource URL`,
          },
        ];
  }

  // With no resource URL to check, an update cannot tell whether the url moved while the provider was unlinked
  return isDefined(existingBinding)
    ? [
        {
          code: McpServerExceptionCode.MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER,
          message: t`A connection provider without a resource URL can only be linked when the MCP server is created`,
          userFriendlyMessage: msg`This connection provider can only be linked when the MCP server is created`,
        },
      ]
    : [];
};
