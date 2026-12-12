import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString, isUndefined } from '@sniptt/guards';
import { isSnakeCaseToolName } from 'twenty-shared/ai';
import { MCP_SERVER_NAME_MAX_LENGTH } from 'twenty-shared/constants';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { getUrlSafely, isDefined, isHttpUrl } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { McpServerExceptionCode } from 'src/engine/metadata-modules/mcp-server/mcp-server.exception';
import {
  type FailedFlatEntityValidation,
  type FlatEntityValidationError,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';

@Injectable()
export class FlatMcpServerValidatorService {
  public validateFlatMcpServerCreation({
    flatEntityToValidate: flatMcpServer,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatMcpServerMaps: optimisticFlatMcpServerMaps,
      flatConnectionProviderMaps: optimisticFlatConnectionProviderMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.mcpServer
  >): FailedFlatEntityValidation<'mcpServer', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatMcpServer.universalIdentifier,
        name: flatMcpServer.name,
      },
      metadataName: 'mcpServer',
      type: 'create',
    });

    validationResult.errors.push(
      ...this.getNameErrors({
        name: flatMcpServer.name,
        universalIdentifier: flatMcpServer.universalIdentifier,
        flatMcpServerMaps: optimisticFlatMcpServerMaps,
      }),
      ...this.getLabelErrors(flatMcpServer.label),
      ...this.getUrlErrors(flatMcpServer.url),
      ...this.getConnectionProviderErrors({
        connectionProviderUniversalIdentifier:
          flatMcpServer.connectionProviderUniversalIdentifier,
        applicationUniversalIdentifier:
          flatMcpServer.applicationUniversalIdentifier,
        flatConnectionProviderMaps: optimisticFlatConnectionProviderMaps,
      }),
      ...this.getUrlBindingErrors({
        url: flatMcpServer.url,
        isUrlChanged: false,
        connectionProviderUniversalIdentifier:
          flatMcpServer.connectionProviderUniversalIdentifier,
        flatConnectionProviderMaps: optimisticFlatConnectionProviderMaps,
      }),
    );

    return validationResult;
  }

  public validateFlatMcpServerDeletion({
    flatEntityToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatMcpServerMaps: optimisticFlatMcpServerMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.mcpServer
  >): FailedFlatEntityValidation<'mcpServer', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatEntityToValidate.universalIdentifier,
        name: flatEntityToValidate.name,
      },
      metadataName: 'mcpServer',
      type: 'delete',
    });

    const existingMcpServer = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatEntityToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatMcpServerMaps,
    });

    if (!isDefined(existingMcpServer)) {
      validationResult.errors.push(this.getNotFoundError());
    }

    return validationResult;
  }

  public validateFlatMcpServerUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatMcpServerMaps: optimisticFlatMcpServerMaps,
      flatConnectionProviderMaps: optimisticFlatConnectionProviderMaps,
    },
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.mcpServer
  >): FailedFlatEntityValidation<'mcpServer', 'update'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'mcpServer',
      type: 'update',
    });

    const existingMcpServer = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatMcpServerMaps,
    });

    if (!isDefined(existingMcpServer)) {
      validationResult.errors.push(this.getNotFoundError());

      return validationResult;
    }

    const { name, label, url, connectionProviderUniversalIdentifier } =
      flatEntityUpdate;

    const isConnectionProviderUpdated = !isUndefined(
      connectionProviderUniversalIdentifier,
    );
    const nextConnectionProviderUniversalIdentifier =
      isConnectionProviderUpdated
        ? connectionProviderUniversalIdentifier
        : existingMcpServer.connectionProviderUniversalIdentifier;

    validationResult.errors.push(
      ...(isDefined(name)
        ? this.getNameErrors({
            name,
            universalIdentifier,
            flatMcpServerMaps: optimisticFlatMcpServerMaps,
          })
        : []),
      ...(isDefined(label) ? this.getLabelErrors(label) : []),
      ...(isDefined(url) ? this.getUrlErrors(url) : []),
      ...(isConnectionProviderUpdated
        ? this.getConnectionProviderErrors({
            connectionProviderUniversalIdentifier,
            applicationUniversalIdentifier:
              existingMcpServer.applicationUniversalIdentifier,
            flatConnectionProviderMaps: optimisticFlatConnectionProviderMaps,
          })
        : []),
    );

    const isUrlChanged = isDefined(url) && url !== existingMcpServer.url;

    if (isUrlChanged || isConnectionProviderUpdated) {
      validationResult.errors.push(
        ...this.getUrlBindingErrors({
          url: url ?? existingMcpServer.url,
          isUrlChanged,
          connectionProviderUniversalIdentifier:
            nextConnectionProviderUniversalIdentifier,
          flatConnectionProviderMaps: optimisticFlatConnectionProviderMaps,
        }),
      );
    }

    return validationResult;
  }

  private getConnectionProviderErrors({
    connectionProviderUniversalIdentifier,
    applicationUniversalIdentifier,
    flatConnectionProviderMaps,
  }: {
    connectionProviderUniversalIdentifier: string | null;
    applicationUniversalIdentifier: string;
    flatConnectionProviderMaps: MetadataUniversalFlatEntityMaps<'connectionProvider'>;
  }): FlatEntityValidationError<McpServerExceptionCode>[] {
    if (!isDefined(connectionProviderUniversalIdentifier)) {
      return [];
    }

    const flatConnectionProvider = findFlatEntityByUniversalIdentifier({
      universalIdentifier: connectionProviderUniversalIdentifier,
      flatEntityMaps: flatConnectionProviderMaps,
    });

    if (!isDefined(flatConnectionProvider)) {
      return [
        {
          code: McpServerExceptionCode.CONNECTION_PROVIDER_NOT_FOUND,
          message: t`Connection provider not found`,
          userFriendlyMessage: msg`Connection provider not found`,
        },
      ];
    }

    if (
      flatConnectionProvider.applicationUniversalIdentifier !==
      applicationUniversalIdentifier
    ) {
      return [
        {
          code: McpServerExceptionCode.CONNECTION_PROVIDER_NOT_IN_APPLICATION,
          message: t`The connection provider belongs to another application`,
          userFriendlyMessage: msg`The connection provider must belong to the same application as the MCP server`,
        },
      ];
    }

    return [];
  }

  private getUrlBindingErrors({
    url,
    isUrlChanged,
    connectionProviderUniversalIdentifier,
    flatConnectionProviderMaps,
  }: {
    url: string;
    isUrlChanged: boolean;
    connectionProviderUniversalIdentifier: string | null;
    flatConnectionProviderMaps: MetadataUniversalFlatEntityMaps<'connectionProvider'>;
  }): FlatEntityValidationError<McpServerExceptionCode>[] {
    if (!isDefined(connectionProviderUniversalIdentifier)) {
      return [];
    }

    const flatConnectionProvider = findFlatEntityByUniversalIdentifier({
      universalIdentifier: connectionProviderUniversalIdentifier,
      flatEntityMaps: flatConnectionProviderMaps,
    });

    if (!isDefined(flatConnectionProvider)) {
      return [];
    }

    if (flatConnectionProvider.type === 'oauth-discovery') {
      const resourceUrl = this.toComparableUrl(
        flatConnectionProvider.oauthDiscoveryConfig?.resourceUrl,
      );

      return isDefined(resourceUrl) && resourceUrl === this.toComparableUrl(url)
        ? []
        : [
            {
              code: McpServerExceptionCode.MCP_SERVER_URL_NOT_CONNECTION_PROVIDER_RESOURCE,
              message: t`MCP server URL does not match the connection provider resource`,
              userFriendlyMessage: msg`The MCP server URL must match the resource of its connection provider`,
            },
          ];
    }

    if (!isUrlChanged) {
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

  private toComparableUrl(url: string | undefined): string | undefined {
    const parsedUrl = isDefined(url) ? getUrlSafely(url) : undefined;

    return isDefined(parsedUrl)
      ? `${parsedUrl.origin}${parsedUrl.pathname.replace(/\/$/, '')}`
      : undefined;
  }

  private getNotFoundError(): FlatEntityValidationError<McpServerExceptionCode> {
    return {
      code: McpServerExceptionCode.MCP_SERVER_NOT_FOUND,
      message: t`MCP server not found`,
      userFriendlyMessage: msg`MCP server not found`,
    };
  }

  private getNameErrors({
    name,
    universalIdentifier,
    flatMcpServerMaps,
  }: {
    name: string;
    universalIdentifier: string;
    flatMcpServerMaps: MetadataUniversalFlatEntityMaps<'mcpServer'>;
  }): FlatEntityValidationError<McpServerExceptionCode>[] {
    const errors: FlatEntityValidationError<McpServerExceptionCode>[] = [];

    if (
      !isSnakeCaseToolName(name) ||
      name.length > MCP_SERVER_NAME_MAX_LENGTH
    ) {
      errors.push({
        code: McpServerExceptionCode.INVALID_MCP_SERVER_NAME,
        message: t`Invalid MCP server name provided`,
        userFriendlyMessage: msg`Use lowercase letters, digits and underscores, starting with a letter`,
      });
    }

    const hasSameName = Object.values(
      flatMcpServerMaps.byUniversalIdentifier,
    ).some(
      (existingMcpServer) =>
        isDefined(existingMcpServer) &&
        existingMcpServer.name === name &&
        existingMcpServer.universalIdentifier !== universalIdentifier,
    );

    if (hasSameName) {
      errors.push({
        code: McpServerExceptionCode.MCP_SERVER_NAME_ALREADY_EXISTS,
        message: t`An MCP server with this name already exists`,
        userFriendlyMessage: msg`An MCP server with this name already exists`,
      });
    }

    return errors;
  }

  private getLabelErrors(
    label: string,
  ): FlatEntityValidationError<McpServerExceptionCode>[] {
    if (isNonEmptyString(label)) {
      return [];
    }

    return [
      {
        code: McpServerExceptionCode.INVALID_MCP_SERVER_INPUT,
        message: t`Label is required`,
        userFriendlyMessage: msg`Label is required`,
      },
    ];
  }

  private getUrlErrors(
    url: string,
  ): FlatEntityValidationError<McpServerExceptionCode>[] {
    if (isHttpUrl(url)) {
      return [];
    }

    return [
      {
        code: McpServerExceptionCode.INVALID_MCP_SERVER_URL,
        message: t`Invalid MCP server URL provided`,
        userFriendlyMessage: msg`Please provide a valid HTTP or HTTPS URL`,
      },
    ];
  }
}
