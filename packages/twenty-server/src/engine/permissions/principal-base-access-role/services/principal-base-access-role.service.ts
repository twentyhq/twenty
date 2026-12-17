import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import {
  buildWorkspaceLockKey,
  WORKSPACE_LOCK_OPTIONS,
} from 'src/engine/core-modules/workspace/constants/workspace-lock.constant';
import {
  type BaseAccessRolePrincipal,
  type PrincipalBaseAccessRole,
} from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { copyAllFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/copy-all-flat-entity-maps-or-throw.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNamesForValidation } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names-for-validation.util';
import {
  buildPrincipalBaseAccessRolesFromToFlatEntityMaps,
  PRINCIPAL_BASE_ACCESS_ROLE_METADATA_NAMES,
} from 'src/engine/permissions/internal/principal-base-access-role/utils/build-principal-base-access-roles-from-to-flat-entity-maps.util';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const DEPENDENCY_METADATA_NAMES = [
  ...new Set(
    PRINCIPAL_BASE_ACCESS_ROLE_METADATA_NAMES.flatMap((metadataName) => [
      metadataName,
      ...getMetadataRelatedMetadataNamesForValidation(metadataName),
    ]),
  ),
];

const DEPENDENCY_FLAT_ENTITY_MAPS_KEYS = DEPENDENCY_METADATA_NAMES.map(
  getMetadataFlatEntityMapsKey,
);

@Injectable()
export class PrincipalBaseAccessRoleService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly applicationService: ApplicationService,
    private readonly cacheLockService: CacheLockService,
  ) {}

  async syncPrincipalBaseAccessRoles({
    workspaceId,
    objectUniversalIdentifiers,
    principalBaseAccessRoles,
  }: {
    workspaceId: string;
    objectUniversalIdentifiers: string[];
    principalBaseAccessRoles: PrincipalBaseAccessRole[];
  }): Promise<void> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const { featureFlagsMap, billingEntitlements, ...flatEntityMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        ...DEPENDENCY_FLAT_ENTITY_MAPS_KEYS,
        'featureFlagsMap',
        'billingEntitlements',
      ]);

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigrationFromTo(
        {
          workspaceId,
          buildOptions: {
            isSystemBuild: true,
            inferDeletionFromMissingEntities: true,
            applicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
          },
          fromToAllFlatEntityMaps:
            buildPrincipalBaseAccessRolesFromToFlatEntityMaps({
              objectUniversalIdentifiers,
              principalBaseAccessRoles,
              flatEntityMaps,
              workspaceCustomApplicationUniversalIdentifier:
                workspaceCustomFlatApplication.universalIdentifier,
              now: new Date().toISOString(),
            }),
          dependencyAllFlatEntityMaps: copyAllFlatEntityMapsOrThrow({
            metadataNames: DEPENDENCY_METADATA_NAMES,
            fromAllFlatEntityMaps: flatEntityMaps,
          }),
          additionalCacheDataMaps: { featureFlagsMap, billingEntitlements },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        'Validation errors occurred while syncing principal base access roles',
      );
    }
  }

  async deletePrincipalBaseAccessRole({
    workspaceId,
    principal,
  }: {
    workspaceId: string;
    principal: BaseAccessRolePrincipal;
  }): Promise<void> {
    await this.cacheLockService.withLock(
      async () => {
        const { workspaceCustomFlatApplication } =
          await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
            { workspaceId },
          );
        const { flatRoleMaps } =
          await this.workspaceCacheService.getOrRecompute(workspaceId, [
            'flatRoleMaps',
          ]);
        const flatRole =
          flatRoleMaps.byUniversalIdentifier[
            getPrincipalBaseAccessRoleUniversalIdentifier({ principal })
          ];

        if (
          !isDefined(flatRole) ||
          !isPrincipalBaseAccessRole(flatRole) ||
          flatRole.applicationId !== workspaceCustomFlatApplication.id
        ) {
          return;
        }

        const result =
          await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
            {
              workspaceId,
              isSystemBuild: true,
              applicationUniversalIdentifier:
                workspaceCustomFlatApplication.universalIdentifier,
              allFlatEntityOperationByMetadataName: {
                role: {
                  flatEntityToCreate: [],
                  flatEntityToUpdate: [],
                  flatEntityToDelete: [flatRole],
                },
              },
            },
          );

        if (result.status === 'fail') {
          throw new WorkspaceMigrationBuilderException(
            result,
            'Validation errors occurred while deleting a principal base access role',
          );
        }
      },
      buildWorkspaceLockKey(workspaceId),
      WORKSPACE_LOCK_OPTIONS,
    );
  }
}
