import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { copyAllFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/copy-all-flat-entity-maps-or-throw.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNamesForValidation } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names-for-validation.util';
import { getSubAllFlatEntityMapsByApplicationIdsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-all-flat-entity-maps-by-application-ids-or-throw.util';
import { restrictFieldMetadataOptionsToSliceOptionRowsThroughMutation } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/restrict-field-metadata-options-to-slice-option-rows-through-mutation.util';
import { MetadataSideEffectEngineService } from 'src/engine/metadata-modules/metadata-side-effect/services/metadata-side-effect-engine.service';
import { getManyToOneRelations } from 'src/engine/metadata-modules/overrides/utils/get-many-to-one-relations.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { WORKSPACE_MIGRATION_ADDITIONAL_CACHE_DATA_MAPS_KEY } from 'src/engine/workspace-manager/workspace-migration/constant/workspace-migration-additional-cache-data-maps-key.constant';
import { IdByUniversalIdentifierByMetadataName } from 'src/engine/workspace-manager/workspace-migration/services/utils/enrich-create-workspace-migration-action-with-ids.util';
import { getTimelineActivityTypeTargetRelationApplicationIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/get-timeline-activity-type-target-relation-application-ids.util';
import { getTriggerSettingsApplicationIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/get-trigger-settings-application-ids.util';
import { WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { FromToAllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { computeUniversalFlatEntityMapsFromToThroughMutation } from 'src/engine/workspace-manager/workspace-migration/utils/compute-universal-flat-entity-maps-from-to-through-mutation.util';
import { InferDeletionFromMissingEntities } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/infer-deletion-from-missing-entities.type';

export type WorkspaceMigrationRelatedFlatEntityMaps =
  Partial<AllFlatEntityMaps> & WorkspaceMigrationBuilderAdditionalCacheDataMaps;

export type FlatEntityMapsBundle = {
  flatApplicationMaps: FlatApplicationCacheMaps;
  allRelatedFlatEntityMaps: WorkspaceMigrationRelatedFlatEntityMaps;
  allMetadataNameCacheToCompute: AllMetadataName[];
};

type ComputeFromToAllFlatEntityMapsAndBuildOptionsArgs = {
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  applicationUniversalIdentifier: string;
  workspaceCustomApplicationUniversalIdentifier: string;
} & FlatEntityMapsBundle;

@Injectable()
export class WorkspaceMigrationFlatEntityMapsService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly metadataSideEffectEngineService: MetadataSideEffectEngineService,
  ) {}

  async getOrRecomputeAllRelatedFlatEntityMaps({
    workspaceId,
    callerMetadataNames,
  }: {
    workspaceId: string;
    callerMetadataNames: AllMetadataName[];
  }): Promise<FlatEntityMapsBundle> {
    const allMetadataNameCacheToCompute = [
      ...new Set(
        [
          ...callerMetadataNames,
          ...this.metadataSideEffectEngineService.getSideEffectRelatedMetadataNames(
            callerMetadataNames,
          ),
        ].flatMap((metadataName) => [
          metadataName,
          ...getMetadataRelatedMetadataNamesForValidation(metadataName),
        ]),
      ),
    ];

    const { flatApplicationMaps, ...allRelatedFlatEntityMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        ...allMetadataNameCacheToCompute.map(getMetadataFlatEntityMapsKey),
        ...WORKSPACE_MIGRATION_ADDITIONAL_CACHE_DATA_MAPS_KEY,
        'flatApplicationMaps',
      ]);

    return {
      flatApplicationMaps,
      allRelatedFlatEntityMaps,
      allMetadataNameCacheToCompute,
    };
  }

  computeFromToAllFlatEntityMapsAndBuildOptions({
    allFlatEntityOperationRecordByMetadataName,
    applicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
    flatApplicationMaps,
    allRelatedFlatEntityMaps,
    allMetadataNameCacheToCompute,
  }: ComputeFromToAllFlatEntityMapsAndBuildOptionsArgs): {
    fromToAllFlatEntityMaps: FromToAllUniversalFlatEntityMaps;
    inferDeletionFromMissingEntities: InferDeletionFromMissingEntities;
    dependencyAllFlatEntityMaps: Partial<AllFlatEntityMaps>;
    additionalCacheDataMaps: WorkspaceMigrationBuilderAdditionalCacheDataMaps;
    idByUniversalIdentifierByMetadataName: IdByUniversalIdentifierByMetadataName;
  } {
    const { dependencyAllFlatEntityMaps, additionalCacheDataMaps } =
      this.computeDependencyAndAdditionalCacheDataMaps({
        allFlatEntityOperationRecordByMetadataName,
        applicationUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier,
        flatApplicationMaps,
        allRelatedFlatEntityMaps,
        allMetadataNameCacheToCompute,
      });

    const fromToAllFlatEntityMaps: FromToAllUniversalFlatEntityMaps = {};
    const idByUniversalIdentifierByMetadataName: IdByUniversalIdentifierByMetadataName =
      {};
    const inferDeletionFromMissingEntities: InferDeletionFromMissingEntities =
      {};
    const allMetadataNameToCompare = Object.keys(
      allFlatEntityOperationRecordByMetadataName,
    ) as AllMetadataName[];

    for (const metadataName of allMetadataNameToCompare) {
      const flatEntityOperations =
        allFlatEntityOperationRecordByMetadataName[metadataName];

      if (!isDefined(flatEntityOperations)) {
        throw new FlatEntityMapsException(
          `Could not load flat entity maps to compare for ${metadataName}, should never occur`,
          FlatEntityMapsExceptionCode.INTERNAL_SERVER_ERROR,
        );
      }

      const flatEntityToCreate = Object.values(
        flatEntityOperations.flatEntityToCreate,
      );
      const flatEntityToUpdate = Object.values(
        flatEntityOperations.flatEntityToUpdate,
      );
      const flatEntityToDelete = Object.values(
        flatEntityOperations.flatEntityToDelete,
      );

      const idByUniversalIdentifier = Object.fromEntries(
        flatEntityToCreate
          .filter(
            (
              flatEntity,
            ): flatEntity is MetadataUniversalFlatEntity<
              typeof metadataName
            > & { id: string } => isDefined(flatEntity.id),
          )
          .map((flatEntity) => [flatEntity.universalIdentifier, flatEntity.id]),
      );

      if (Object.keys(idByUniversalIdentifier).length > 0) {
        idByUniversalIdentifierByMetadataName[metadataName] =
          idByUniversalIdentifier;
      }

      const flatEntityMapsKey = getMetadataFlatEntityMapsKey(metadataName);
      const flatEntityMaps = allRelatedFlatEntityMaps[flatEntityMapsKey];

      if (!isDefined(flatEntityMaps)) {
        throw new FlatEntityMapsException(
          `Flat entity maps for ${metadataName} were not pre-fetched; the up-front cache key union must cover every metadata name the side-effect expansion can add`,
          FlatEntityMapsExceptionCode.INTERNAL_SERVER_ERROR,
        );
      }

      // @ts-expect-error Metadata flat entity maps cache key and metadataName colliding
      fromToAllFlatEntityMaps[flatEntityMapsKey] =
        computeUniversalFlatEntityMapsFromToThroughMutation({
          flatEntityMaps: structuredClone(flatEntityMaps),
          flatEntityToCreate,
          flatEntityToDelete,
          flatEntityToUpdate,
        });

      if (flatEntityToDelete.length > 0) {
        inferDeletionFromMissingEntities[metadataName] = true;
      }
    }

    return {
      fromToAllFlatEntityMaps,
      inferDeletionFromMissingEntities,
      dependencyAllFlatEntityMaps,
      additionalCacheDataMaps,
      idByUniversalIdentifierByMetadataName,
    };
  }

  private computeDependencyAndAdditionalCacheDataMaps({
    allFlatEntityOperationRecordByMetadataName,
    applicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
    flatApplicationMaps,
    allRelatedFlatEntityMaps,
    allMetadataNameCacheToCompute,
  }: ComputeFromToAllFlatEntityMapsAndBuildOptionsArgs) {
    const dependencyAllFlatEntityMaps =
      applicationUniversalIdentifier ===
      workspaceCustomApplicationUniversalIdentifier
        ? copyAllFlatEntityMapsOrThrow({
            metadataNames: allMetadataNameCacheToCompute,
            fromAllFlatEntityMaps: allRelatedFlatEntityMaps,
          })
        : getSubAllFlatEntityMapsByApplicationIdsOrThrow({
            applicationIds: this.computeAllInvolvedApplicationIds({
              allFlatEntityOperationRecordByMetadataName,
              flatApplicationMaps,
              applicationUniversalIdentifier,
              allRelatedFlatEntityMaps,
            }),
            metadataNames: allMetadataNameCacheToCompute,
            fromAllFlatEntityMaps: allRelatedFlatEntityMaps,
          });

    restrictFieldMetadataOptionsToSliceOptionRowsThroughMutation({
      allFlatEntityMapsToMutate: dependencyAllFlatEntityMaps,
    });

    const additionalCacheDataMaps =
      WORKSPACE_MIGRATION_ADDITIONAL_CACHE_DATA_MAPS_KEY.reduce<WorkspaceMigrationBuilderAdditionalCacheDataMaps>(
        (acc, additionalCacheDataMapsKey) => {
          return {
            ...acc,
            [additionalCacheDataMapsKey]:
              allRelatedFlatEntityMaps[additionalCacheDataMapsKey],
          };
        },
        {} as WorkspaceMigrationBuilderAdditionalCacheDataMaps,
      );

    return {
      dependencyAllFlatEntityMaps,
      additionalCacheDataMaps,
    };
  }

  private computeAllInvolvedApplicationIds({
    allFlatEntityOperationRecordByMetadataName,
    flatApplicationMaps,
    applicationUniversalIdentifier,
    allRelatedFlatEntityMaps,
  }: {
    allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
    flatApplicationMaps: FlatApplicationCacheMaps;
    applicationUniversalIdentifier: string;
    allRelatedFlatEntityMaps: Partial<AllFlatEntityMaps>;
  }): string[] {
    const applicationIds = new Set<string>();

    const applicationId =
      flatApplicationMaps.idByUniversalIdentifier[
        applicationUniversalIdentifier
      ];

    const twentyStandardApplicationId =
      flatApplicationMaps.idByUniversalIdentifier[
        TWENTY_STANDARD_APPLICATION.universalIdentifier
      ];

    if (!isDefined(twentyStandardApplicationId)) {
      throw new FlatEntityMapsException(
        'Twenty standard application not found in workspace',
        FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
      );
    }

    if (isDefined(applicationId)) {
      applicationIds.add(applicationId);
    }

    const isBuildingTwentyStandardApplication =
      applicationUniversalIdentifier ===
      TWENTY_STANDARD_APPLICATION.universalIdentifier;

    if (!isBuildingTwentyStandardApplication) {
      applicationIds.add(twentyStandardApplicationId);
    }

    for (const targetRelationApplicationId of getTimelineActivityTypeTargetRelationApplicationIds(
      {
        timelineActivityTypeOperations:
          allFlatEntityOperationRecordByMetadataName.timelineActivityType,
        flatFieldMetadataMaps: allRelatedFlatEntityMaps.flatFieldMetadataMaps,
      },
    )) {
      applicationIds.add(targetRelationApplicationId);
    }

    for (const triggerSettingsApplicationId of getTriggerSettingsApplicationIds(
      {
        triggerOperations: allFlatEntityOperationRecordByMetadataName.trigger,
        flatObjectMetadataMaps: allRelatedFlatEntityMaps.flatObjectMetadataMaps,
        flatFieldMetadataMaps: allRelatedFlatEntityMaps.flatFieldMetadataMaps,
      },
    )) {
      applicationIds.add(triggerSettingsApplicationId);
    }

    const metadataNameByReferencedFlatEntity = new Map<
      SyncableFlatEntity,
      AllMetadataName
    >();

    for (const metadataName of Object.keys(
      allFlatEntityOperationRecordByMetadataName,
    ) as AllMetadataName[]) {
      const flatEntityOperations =
        allFlatEntityOperationRecordByMetadataName[metadataName];

      if (!isDefined(flatEntityOperations)) {
        continue;
      }

      const { flatEntityToCreate, flatEntityToUpdate, flatEntityToDelete } =
        flatEntityOperations;

      for (const flatEntity of [
        ...Object.values(flatEntityToCreate),
        ...Object.values(flatEntityToUpdate),
        ...Object.values(flatEntityToDelete),
      ]) {
        const entityApplicationId =
          flatApplicationMaps.idByUniversalIdentifier[
            flatEntity.applicationUniversalIdentifier
          ];

        if (isDefined(entityApplicationId)) {
          applicationIds.add(entityApplicationId);
        }

        for (const referenced of this.findReferencedFlatEntities({
          metadataName,
          flatEntity,
          allRelatedFlatEntityMaps,
        })) {
          metadataNameByReferencedFlatEntity.set(
            referenced.flatEntity,
            referenced.metadataName,
          );
        }
      }
    }

    // A referenced entity can point at another application, like a view on its object
    for (const [
      flatEntity,
      metadataName,
    ] of metadataNameByReferencedFlatEntity) {
      applicationIds.add(flatEntity.applicationId);

      for (const referenced of this.findReferencedFlatEntities({
        metadataName,
        flatEntity,
        allRelatedFlatEntityMaps,
      })) {
        applicationIds.add(referenced.flatEntity.applicationId);
      }
    }

    return [...applicationIds];
  }

  private findReferencedFlatEntities({
    metadataName,
    flatEntity,
    allRelatedFlatEntityMaps,
  }: {
    metadataName: AllMetadataName;
    flatEntity: object;
    allRelatedFlatEntityMaps: Partial<AllFlatEntityMaps>;
  }): { metadataName: AllMetadataName; flatEntity: SyncableFlatEntity }[] {
    return getManyToOneRelations(metadataName).flatMap((relation) => {
      const referencedUniversalIdentifier = (
        flatEntity as Record<string, unknown>
      )[relation.universalForeignKey];

      if (!isNonEmptyString(referencedUniversalIdentifier)) {
        return [];
      }

      const flatEntityMaps: FlatEntityMaps<SyncableFlatEntity> | undefined =
        allRelatedFlatEntityMaps[
          getMetadataFlatEntityMapsKey(relation.metadataName)
        ];
      const referencedFlatEntity =
        flatEntityMaps?.byUniversalIdentifier[referencedUniversalIdentifier];

      return isDefined(referencedFlatEntity)
        ? [
            {
              metadataName: relation.metadataName,
              flatEntity: referencedFlatEntity,
            },
          ]
        : [];
    });
  }
}
