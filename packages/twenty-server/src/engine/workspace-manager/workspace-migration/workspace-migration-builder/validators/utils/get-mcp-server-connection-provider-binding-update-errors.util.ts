import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { McpServerExceptionCode } from 'src/engine/metadata-modules/mcp-server/mcp-server.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatMcpServer } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-mcp-server.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';
import { getMcpServerConnectionProviderBindingErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-mcp-server-connection-provider-binding-errors.util';

type McpServerConnectionProviderBinding = Pick<
  UniversalFlatMcpServer,
  'url' | 'connectionProviderUniversalIdentifier'
>;

export const getMcpServerConnectionProviderBindingUpdateErrors = ({
  existingBinding,
  nextBinding,
  flatConnectionProviderMaps,
  buildOptions,
}: {
  existingBinding: McpServerConnectionProviderBinding;
  nextBinding: McpServerConnectionProviderBinding;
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

  if (
    existingBinding.connectionProviderUniversalIdentifier ===
    nextBinding.connectionProviderUniversalIdentifier
  ) {
    if (existingBinding.url === nextBinding.url) {
      return [];
    }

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

  if (isDefined(flatConnectionProvider.oauthDiscoveryConfig?.resourceUrl)) {
    return getMcpServerConnectionProviderBindingErrors({
      binding: nextBinding,
      flatConnectionProviderMaps,
    });
  }

  const isSyncedByProviderApplication =
    buildOptions.applicationUniversalIdentifier ===
      flatConnectionProvider.applicationUniversalIdentifier &&
    buildOptions.applicationUniversalIdentifier !==
      buildOptions.workspaceCustomApplicationUniversalIdentifier;

  if (isSyncedByProviderApplication) {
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
