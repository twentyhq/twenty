import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application.type';
import { fromApplicationPermissionGrantToUniversalFlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/utils/from-application-permission-grant-to-universal-flat-role-application.util';
import { type UpsertRoleApplicationsInput } from 'src/engine/metadata-modules/role-application/dtos/upsert-role-applications.input';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class RoleApplicationService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
  ) {}

  public async findFlatRoleApplicationsByRoleId({
    workspaceId,
    roleId,
  }: {
    workspaceId: string;
    roleId: string;
  }): Promise<FlatRoleApplication[]> {
    const { flatRoleMaps, flatRoleApplicationMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps', 'flatRoleApplicationMaps'],
        },
      );

    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: roleId,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(flatRole)) {
      return [];
    }

    return findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatRole.roleApplicationIds,
      flatEntityMaps: flatRoleApplicationMaps,
    });
  }

  public async upsertRoleApplications({
    workspaceId,
    input,
  }: {
    workspaceId: string;
    input: UpsertRoleApplicationsInput;
  }): Promise<FlatRoleApplication[]> {
    const { flatRoleMaps, flatRoleApplicationMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps', 'flatRoleApplicationMaps'],
        },
      );

    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: input.roleId,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(flatRole)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_NOT_FOUND,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
        {
          userFriendlyMessage: msg`The role you are trying to modify could not be found.`,
        },
      );
    }

    const authorizedApplicationIds = input.roleApplications.map(
      ({ authorizedApplicationId }) => authorizedApplicationId,
    );

    if (
      new Set(authorizedApplicationIds).size !== authorizedApplicationIds.length
    ) {
      throw new PermissionsException(
        'An application is listed more than once',
        PermissionsExceptionCode.INVALID_ARG,
        {
          userFriendlyMessage: msg`An application is listed more than once.`,
        },
      );
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const desiredRoleApplications = input.roleApplications.map(
      (roleApplication) => ({
        ...roleApplication,
        authorizedFlatApplication: findActiveFlatApplicationById(
          flatApplicationMaps,
          roleApplication.authorizedApplicationId,
        ),
      }),
    );

    const unknownApplicationIds = desiredRoleApplications
      .filter(
        ({ authorizedFlatApplication }) =>
          !isDefined(authorizedFlatApplication),
      )
      .map(({ authorizedApplicationId }) => authorizedApplicationId);

    if (unknownApplicationIds.length > 0) {
      throw new PermissionsException(
        `Applications not installed in the workspace: ${unknownApplicationIds.join(', ')}`,
        PermissionsExceptionCode.INVALID_ARG,
        {
          userFriendlyMessage: msg`Some of the applications you selected are not installed in this workspace.`,
        },
      );
    }

    const desiredRoleApplicationByAuthorizedApplicationUniversalIdentifier =
      new Map(
        desiredRoleApplications.flatMap(
          ({ authorizedFlatApplication, ...roleApplication }) =>
            isDefined(authorizedFlatApplication)
              ? [
                  [
                    authorizedFlatApplication.universalIdentifier,
                    roleApplication,
                  ] as const,
                ]
              : [],
        ),
      );

    const currentFlatRoleApplications = findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatRole.roleApplicationIds,
      flatEntityMaps: flatRoleApplicationMaps,
    });

    const currentAuthorizedApplicationUniversalIdentifiers = new Set(
      currentFlatRoleApplications.map(
        ({ authorizedApplicationUniversalIdentifier }) =>
          authorizedApplicationUniversalIdentifier,
      ),
    );

    const now = new Date().toISOString();

    const flatEntityToCreate = [
      ...desiredRoleApplicationByAuthorizedApplicationUniversalIdentifier,
    ]
      .filter(
        ([authorizedApplicationUniversalIdentifier]) =>
          !currentAuthorizedApplicationUniversalIdentifiers.has(
            authorizedApplicationUniversalIdentifier,
          ),
      )
      .map(
        ([
          authorizedApplicationUniversalIdentifier,
          { canAccessApplication, canAccessAllPermissionFlags },
        ]) =>
          fromApplicationPermissionGrantToUniversalFlatRoleApplication({
            applicationPermissionGrant: {
              applicationUniversalIdentifier:
                authorizedApplicationUniversalIdentifier,
              canAccessApplication,
              canAccessAllPermissionFlags,
            },
            roleUniversalIdentifier: flatRole.universalIdentifier,
            applicationUniversalIdentifier:
              flatRole.applicationUniversalIdentifier,
            now,
          }),
      );

    const flatEntityToUpdate = currentFlatRoleApplications.flatMap(
      (currentFlatRoleApplication) => {
        const desiredRoleApplication =
          desiredRoleApplicationByAuthorizedApplicationUniversalIdentifier.get(
            currentFlatRoleApplication.authorizedApplicationUniversalIdentifier,
          );

        if (
          !isDefined(desiredRoleApplication) ||
          (desiredRoleApplication.canAccessApplication ===
            currentFlatRoleApplication.canAccessApplication &&
            desiredRoleApplication.canAccessAllPermissionFlags ===
              currentFlatRoleApplication.canAccessAllPermissionFlags)
        ) {
          return [];
        }

        return [
          {
            ...currentFlatRoleApplication,
            canAccessApplication: desiredRoleApplication.canAccessApplication,
            canAccessAllPermissionFlags:
              desiredRoleApplication.canAccessAllPermissionFlags,
            updatedAt: now,
          },
        ];
      },
    );

    const flatEntityToDelete = currentFlatRoleApplications.filter(
      ({ authorizedApplicationUniversalIdentifier }) =>
        !desiredRoleApplicationByAuthorizedApplicationUniversalIdentifier.has(
          authorizedApplicationUniversalIdentifier,
        ),
    );

    if (
      flatEntityToCreate.length === 0 &&
      flatEntityToUpdate.length === 0 &&
      flatEntityToDelete.length === 0
    ) {
      return currentFlatRoleApplications;
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const buildAndRunResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            roleApplication: {
              flatEntityToCreate,
              flatEntityToDelete,
              flatEntityToUpdate,
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (buildAndRunResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        buildAndRunResult,
        'Validation errors occurred while upserting role applications',
      );
    }

    return this.findFlatRoleApplicationsByRoleId({
      workspaceId,
      roleId: input.roleId,
    });
  }
}
