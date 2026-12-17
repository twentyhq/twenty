import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { buildUniversalFlatRoleApplicationToCreate } from 'src/engine/metadata-modules/flat-role-application/utils/build-universal-flat-role-application-to-create.util';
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

  public async findAuthorizedApplicationIdsByRoleId({
    workspaceId,
    roleId,
  }: {
    workspaceId: string;
    roleId: string;
  }): Promise<string[]> {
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
    }).map(({ authorizedApplicationId }) => authorizedApplicationId);
  }

  public async upsertRoleApplications({
    workspaceId,
    input,
  }: {
    workspaceId: string;
    input: UpsertRoleApplicationsInput;
  }): Promise<string[]> {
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

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const authorizedApplicationIds = [
      ...new Set(input.authorizedApplicationIds),
    ];

    const authorizedFlatApplications = authorizedApplicationIds.map(
      (authorizedApplicationId) => ({
        authorizedApplicationId,
        authorizedFlatApplication: findActiveFlatApplicationById(
          flatApplicationMaps,
          authorizedApplicationId,
        ),
      }),
    );

    const unknownApplicationIds = authorizedFlatApplications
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

    const inputAuthorizedApplicationUniversalIdentifiers = new Set(
      authorizedFlatApplications
        .map(
          ({ authorizedFlatApplication }) =>
            authorizedFlatApplication?.universalIdentifier,
        )
        .filter(isDefined),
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

    const flatEntityToCreate = [
      ...inputAuthorizedApplicationUniversalIdentifiers,
    ]
      .filter(
        (authorizedApplicationUniversalIdentifier) =>
          !currentAuthorizedApplicationUniversalIdentifiers.has(
            authorizedApplicationUniversalIdentifier,
          ),
      )
      .map((authorizedApplicationUniversalIdentifier) =>
        buildUniversalFlatRoleApplicationToCreate({
          roleUniversalIdentifier: flatRole.universalIdentifier,
          roleOwnerApplicationUniversalIdentifier:
            flatRole.applicationUniversalIdentifier,
          authorizedApplicationUniversalIdentifier,
        }),
      );

    const flatEntityToDelete = currentFlatRoleApplications.filter(
      ({ authorizedApplicationUniversalIdentifier }) =>
        !inputAuthorizedApplicationUniversalIdentifiers.has(
          authorizedApplicationUniversalIdentifier,
        ),
    );

    if (flatEntityToCreate.length === 0 && flatEntityToDelete.length === 0) {
      return authorizedApplicationIds;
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
              flatEntityToUpdate: [],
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

    return this.findAuthorizedApplicationIdsByRoleId({
      workspaceId,
      roleId: input.roleId,
    });
  }
}
