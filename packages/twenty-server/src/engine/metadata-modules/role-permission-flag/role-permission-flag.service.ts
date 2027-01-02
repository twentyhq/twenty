import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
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

    const role = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: input.roleId,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(role)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_NOT_FOUND,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
        {
          userFriendlyMessage: msg`The role you are trying to modify could not be found.`,
        },
      );
    }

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

    const currentRolePermissionFlags = this.findRoleWidePermissionFlags({
      flatRolePermissionFlagMaps,
      roleId: role.id,
    });

    const inputSet = new Set(input.permissionFlagUniversalIdentifiers);
    const existingSet = new Set(
      currentRolePermissionFlags.map(
        (rolePermissionFlag) =>
          rolePermissionFlag.permissionFlagUniversalIdentifier,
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

    const flatEntityToDelete = currentRolePermissionFlags.filter(
      (rolePermissionFlag) =>
        !inputSet.has(rolePermissionFlag.permissionFlagUniversalIdentifier),
    );

    if (flatEntityToCreate.length === 0 && flatEntityToDelete.length === 0) {
      return currentRolePermissionFlags;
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

    return this.findRoleWidePermissionFlags({
      flatRolePermissionFlagMaps: freshFlatRolePermissionFlagMaps,
      roleId: role.id,
    });
  }

  private findRoleWidePermissionFlags({
    flatRolePermissionFlagMaps,
    roleId,
  }: {
    flatRolePermissionFlagMaps: FlatEntityMaps<FlatRolePermissionFlag>;
    roleId: string;
  }): FlatRolePermissionFlag[] {
    return Object.values(flatRolePermissionFlagMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (rolePermissionFlag) =>
          !isRolePermissionFlagOnOneItem(rolePermissionFlag) &&
          rolePermissionFlag.roleId === roleId,
      );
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
