import { Injectable } from '@nestjs/common';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type PrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNamesForValidation } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names-for-validation.util';
import {
  buildPrincipalBaseAccessRolesFromToFlatEntityMaps,
  PRINCIPAL_BASE_ACCESS_ROLE_METADATA_NAMES,
} from 'src/engine/permissions/principal-base-access-role/utils/build-principal-base-access-roles-from-to-flat-entity-maps.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const DEPENDENCY_FLAT_ENTITY_MAPS_KEYS = [
  ...new Set(
    PRINCIPAL_BASE_ACCESS_ROLE_METADATA_NAMES.flatMap((metadataName) => [
      metadataName,
      ...getMetadataRelatedMetadataNamesForValidation(metadataName),
    ]),
  ),
].map(getMetadataFlatEntityMapsKey);

@Injectable()
export class PrincipalBaseAccessRoleService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly applicationService: ApplicationService,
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
          dependencyAllFlatEntityMaps: structuredClone(flatEntityMaps),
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
}
