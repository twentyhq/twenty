import { msg, t } from '@lingui/core/macro';
import { checkResourceAllowed } from '@modelcontextprotocol/client';
import { getUrlSafely, isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { McpServerExceptionCode } from 'src/engine/metadata-modules/mcp-server/mcp-server.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatMcpServer } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-mcp-server.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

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

// Tokens minted for the provider's resource must not be sent to another host.
export const getMcpServerConnectionProviderBindingErrors = ({
  existingBinding,
  nextBinding,
  flatConnectionProviderMaps,
  buildOptions,
}: {
  existingBinding: McpServerConnectionBinding | undefined;
  nextBinding: McpServerConnectionBinding;
  flatConnectionProviderMaps: MetadataUniversalFlatEntityMaps<'connectionProvider'>;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    | 'applicationUniversalIdentifier'
    | 'workspaceCustomApplicationUniversalIdentifier'
  >;
}): FlatEntityValidationError<McpServerExceptionCode>[] => {
  if (!isDefined(nextBinding.connectionProviderUniversalIdentifier)) {
    return [];
  }

  const isConnectionProviderKept =
    existingBinding?.connectionProviderUniversalIdentifier ===
    nextBinding.connectionProviderUniversalIdentifier;

  if (isConnectionProviderKept && existingBinding?.url === nextBinding.url) {
    return [];
  }

  if (isConnectionProviderKept) {
    return [
      {
        code: McpServerExceptionCode.MCP_SERVER_URL_CHANGE_WHILE_CONNECTED,
        message: t`Disconnect the MCP server before changing its URL`,
        userFriendlyMessage: msg`Disconnect the MCP server before changing its URL`,
      },
    ];
  }

  const flatConnectionProvider = findFlatEntityByUniversalIdentifier({
    universalIdentifier: nextBinding.connectionProviderUniversalIdentifier,
    flatEntityMaps: flatConnectionProviderMaps,
  });

  if (!isDefined(flatConnectionProvider)) {
    return [];
  }

  const resourceUrl = flatConnectionProvider.oauthDiscoveryConfig?.resourceUrl;

  if (
    isDefined(resourceUrl) &&
    isUrlServedByResource({ url: nextBinding.url, resourceUrl })
  ) {
    return [];
  }

  if (isDefined(resourceUrl)) {
    return [
      {
        code: McpServerExceptionCode.MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER,
        message: t`The MCP server URL is not served by the connection provider resource URL`,
        userFriendlyMessage: msg`The MCP server URL must match the connection provider resource URL`,
      },
    ];
  }

  const isSyncedByProviderApplication =
    buildOptions.applicationUniversalIdentifier ===
      flatConnectionProvider.applicationUniversalIdentifier &&
    buildOptions.applicationUniversalIdentifier !==
      buildOptions.workspaceCustomApplicationUniversalIdentifier;

  if (!isDefined(existingBinding) || isSyncedByProviderApplication) {
    return [];
  }

  return [
    {
      code: McpServerExceptionCode.MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER,
      message: t`A connection provider without a resource URL can only be linked when the MCP server is created`,
      userFriendlyMessage: msg`This connection provider can only be linked when the MCP server is created`,
    },
  ];
};
