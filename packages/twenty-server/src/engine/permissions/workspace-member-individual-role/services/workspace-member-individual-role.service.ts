import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import {
  buildWorkspaceLockKey,
  WORKSPACE_LOCK_OPTIONS,
} from 'src/engine/core-modules/workspace/constants/workspace-lock.constant';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  type WorkspaceMemberIndividualRole,
  type WorkspaceMemberIndividualRoleRules,
} from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNamesForValidation } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names-for-validation.util';
import {
  buildWorkspaceMemberIndividualRolesFromToFlatEntityMaps,
  WORKSPACE_MEMBER_INDIVIDUAL_ROLE_METADATA_NAMES,
} from 'src/engine/permissions/workspace-member-individual-role/utils/build-workspace-member-individual-roles-from-to-flat-entity-maps.util';
import { getWorkspaceMemberIndividualRolePrincipals } from 'src/engine/permissions/workspace-member-individual-role/utils/get-workspace-member-individual-role-principals.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const DEPENDENCY_FLAT_ENTITY_MAPS_KEYS = [
  ...new Set(
    WORKSPACE_MEMBER_INDIVIDUAL_ROLE_METADATA_NAMES.flatMap((metadataName) => [
      metadataName,
      ...getMetadataRelatedMetadataNamesForValidation(metadataName),
    ]),
  ),
].map(getMetadataFlatEntityMapsKey);

@Injectable()
export class WorkspaceMemberIndividualRoleService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly cacheLockService: CacheLockService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly applicationService: ApplicationService,
  ) {}

  async syncIndividualRoles({
    workspaceId,
    objectUniversalIdentifiers,
    findRules,
  }: {
    workspaceId: string;
    objectUniversalIdentifiers: string[];
    findRules: () => Promise<WorkspaceMemberIndividualRoleRules | undefined>;
  }): Promise<void> {
    await this.cacheLockService.withLock(
      async () => {
        const workspace = await this.workspaceRepository.findOneBy({
          id: workspaceId,
        });

        if (!isDefined(workspace)) {
          return;
        }

        await this.writeIndividualRoles({
          workspaceId,
          objectUniversalIdentifiers,
          individualRoles: await this.buildIndividualRoles({
            workspaceId,
            objectUniversalIdentifiers,
            rules: await findRules(),
          }),
        });
        await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
          'rolesPermissions',
        ]);
      },
      buildWorkspaceLockKey(workspaceId),
      WORKSPACE_LOCK_OPTIONS,
    );
  }

  private async buildIndividualRoles({
    workspaceId,
    objectUniversalIdentifiers,
    rules,
  }: {
    workspaceId: string;
    objectUniversalIdentifiers: string[];
    rules: WorkspaceMemberIndividualRoleRules | undefined;
  }): Promise<WorkspaceMemberIndividualRole[]> {
    const { flatWorkspaceMemberMaps, flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
        'flatObjectMetadataMaps',
      ]);
    const existingObjectUniversalIdentifiers =
      objectUniversalIdentifiers.filter((objectUniversalIdentifier) =>
        isDefined(
          flatObjectMetadataMaps.byUniversalIdentifier[
            objectUniversalIdentifier
          ],
        ),
      );

    return getWorkspaceMemberIndividualRolePrincipals({
      flatWorkspaceMemberMaps,
    }).map((principal) => {
      if (!isDefined(rules)) {
        return { principal, recordsPermissions: { objects: [] } };
      }

      const objectsRecordsPermissions =
        rules.buildObjectsRecordsPermissions(principal);

      return {
        principal,
        recordsPermissions: {
          objects: existingObjectUniversalIdentifiers.map(
            (objectUniversalIdentifier) => ({
              ...objectsRecordsPermissions.find(
                (objectRecordsPermissions) =>
                  objectRecordsPermissions.objectUniversalIdentifier ===
                  objectUniversalIdentifier,
              ),
              objectUniversalIdentifier,
              canReadAllRecords: false,
              canCreateAllRecords: false,
              canUpdateAllRecords: false,
              canSoftDeleteAllRecords: false,
              canDestroyAllRecords: false,
            }),
          ),
        },
        unreadableNestedFields: rules.unreadableNestedFields,
      };
    });
  }

  private async writeIndividualRoles({
    workspaceId,
    objectUniversalIdentifiers,
    individualRoles,
  }: {
    workspaceId: string;
    objectUniversalIdentifiers: string[];
    individualRoles: WorkspaceMemberIndividualRole[];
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
            buildWorkspaceMemberIndividualRolesFromToFlatEntityMaps({
              objectUniversalIdentifiers,
              individualRoles,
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
        'Validation errors occurred while syncing workspace member individual roles',
      );
    }
  }
}
