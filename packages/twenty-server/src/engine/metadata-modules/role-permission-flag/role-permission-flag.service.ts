import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { fromCreateRolePermissionFlagInputToFlatRolePermissionFlagToCreate } from 'src/engine/metadata-modules/flat-role-permission-flag/utils/from-create-role-permission-flag-input-to-flat-role-permission-flag-to-create.util';
import { isRolePermissionFlagOnOneItem } from 'src/engine/metadata-modules/role-permission-flag/utils/is-role-permission-flag-on-one-item.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class RolePermissionFlagService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
  ) {}

  public async findPermissionFlagUniversalIdentifiersByKeys({
    workspaceId,
    permissionFlagKeys,
  }: {
    workspaceId: string;
    permissionFlagKeys: string[];
  }): Promise<string[]> {
    const { flatPermissionFlagMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatPermissionFlagMaps'] },
      );
    const permissionFlagUniversalIdentifierByKey = new Map(
      Object.values(flatPermissionFlagMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map((permissionFlag) => [
          permissionFlag.key,
          permissionFlag.universalIdentifier,
        ]),
    );

    this.validatePermissionFlagsExistOrThrow(
      permissionFlagKeys.filter(
        (permissionFlagKey) =>
          !permissionFlagUniversalIdentifierByKey.has(permissionFlagKey),
      ),
    );

    return permissionFlagKeys
      .map((permissionFlagKey) =>
        permissionFlagUniversalIdentifierByKey.get(permissionFlagKey),
      )
      .filter(isDefined);
  }

  public async upsertPermissionFlags({
    workspaceId,
    authContext,
    input,
  }: {
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
    input: {
      roleId: string;
      permissionFlagUniversalIdentifiers: string[];
    };
  }): Promise<FlatRolePermissionFlag[]> {
    const { flatPermissionFlagMaps, flatRolePermissionFlagMaps, flatRoleMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPermissionFlagMaps',
            'flatRolePermissionFlagMaps',
            'flatRoleMaps',
          ],
        },
      );

    const roleUniversalId = flatRoleMaps.universalIdentifierById[input.roleId];
    const role = isDefined(roleUniversalId)
      ? flatRoleMaps.byUniversalIdentifier[roleUniversalId]
      : undefined;

    if (!isDefined(role)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_NOT_FOUND,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
        {
          userFriendlyMessage: msg`The role you are trying to modify could not be found.`,
        },
      );
    }

    const roleUniversalIdentifier = role.universalIdentifier;
    const permissionFlags = input.permissionFlagUniversalIdentifiers.map(
      (permissionFlagUniversalIdentifier) =>
        flatPermissionFlagMaps.byUniversalIdentifier[
          permissionFlagUniversalIdentifier
        ],
    );

    this.validatePermissionFlagsExistOrThrow(
      input.permissionFlagUniversalIdentifiers.filter(
        (_permissionFlagUniversalIdentifier, index) =>
          !isDefined(permissionFlags[index]),
      ),
    );

    const currentRolePermissionFlagsForRole = Object.values(
      flatRolePermissionFlagMaps.byUniversalIdentifier,
    ).filter(
      (pf): pf is FlatRolePermissionFlag =>
        isDefined(pf) &&
        !isRolePermissionFlagOnOneItem(pf) &&
        pf.roleUniversalIdentifier === roleUniversalIdentifier,
    );

    const inputSet = new Set(input.permissionFlagUniversalIdentifiers);
    const existingSet = new Set(
      currentRolePermissionFlagsForRole.map(
        (pf) => pf.permissionFlagUniversalIdentifier,
      ),
    );

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const flatEntityToCreate = permissionFlags
      .filter(isDefined)
      .filter(
        (permissionFlag) =>
          !existingSet.has(permissionFlag.universalIdentifier),
      )
      .map((permissionFlag) =>
        fromCreateRolePermissionFlagInputToFlatRolePermissionFlagToCreate({
          createRolePermissionFlagInput: {
            roleId: input.roleId,
            permissionFlagId: permissionFlag.id,
          },
          flatApplication: workspaceCustomFlatApplication,
          flatPermissionFlagMaps,
          flatRoleMaps,
        }),
      );

    const flatEntityToDelete = currentRolePermissionFlagsForRole.filter(
      (pf) => !inputSet.has(pf.permissionFlagUniversalIdentifier),
    );

    if (flatEntityToCreate.length === 0 && flatEntityToDelete.length === 0) {
      return currentRolePermissionFlagsForRole.filter((pf) =>
        inputSet.has(pf.permissionFlagUniversalIdentifier),
      );
    }

    const buildAndRunResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            rolePermissionFlag: {
              flatEntityToCreate,
              flatEntityToDelete,
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          authContext,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (buildAndRunResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        buildAndRunResult,
        'Validation errors occurred while upserting permission flags',
      );
    }

    const { flatRolePermissionFlagMaps: freshFlatRolePermissionFlagMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRolePermissionFlagMaps'],
        },
      );

    const resultFlags = Object.values(
      freshFlatRolePermissionFlagMaps.byUniversalIdentifier,
    ).filter(
      (pf): pf is FlatRolePermissionFlag =>
        isDefined(pf) &&
        !isRolePermissionFlagOnOneItem(pf) &&
        pf.roleUniversalIdentifier === roleUniversalIdentifier,
    );

    return resultFlags;
  }

  private validatePermissionFlagsExistOrThrow(
    missingPermissionFlags: string[],
  ): void {
    if (missingPermissionFlags.length === 0) {
      return;
    }

    throw new PermissionsException(
      `${PermissionsExceptionMessage.INVALID_SETTING}: ${missingPermissionFlags.join(', ')}`,
      PermissionsExceptionCode.INVALID_SETTING,
      {
        userFriendlyMessage: msg`Some of the permissions you selected are not valid. Please try again with valid permission settings.`,
      },
    );
  }
}
