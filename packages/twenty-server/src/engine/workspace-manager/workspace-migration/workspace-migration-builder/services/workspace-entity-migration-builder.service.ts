import { Inject } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import {
  isValidUniversalIdentifier,
  MINIMUM_UNIVERSAL_IDENTIFIER_UUID_VERSION,
} from 'twenty-shared/application';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { type FromTo } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { LoggerService } from 'src/engine/core-modules/logger/logger.service';
import { WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/workspace-migration-duration-ms-bucket-boundaries.constant';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { PRIVATABLE_ENTITY_NOT_FOUND_CODE } from 'src/engine/permissions/metadata-permissions/constants/privatable-entity-not-found-code.constant';
import { assignPrivatableEntityCreatorOnCreate } from 'src/engine/permissions/metadata-permissions/utils/assign-privatable-entity-creator-on-create.util';
import { getPrivatableEntityPrivacyValidationErrors } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-entity-privacy-validation-errors.util';
import { isUniversalFlatEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-universal-flat-entity-visible-to-caller.util';
import { WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { UniversalFlatEntityDiff } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-diff.type';
import { UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { addUniversalFlatEntityToUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-and-related-entity-maps-through-mutation-or-throw.util';
import { deleteUniversalFlatEntityForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/delete-universal-flat-entity-foreign-key-aggregators.util';
import { deleteUniversalFlatEntityFromUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/delete-universal-flat-entity-from-universal-flat-entity-and-related-entity-maps-through-mutation-or-throw.util';
import { deleteFlatEntityForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/delete-flat-entity-foreign-key-aggregators.util';
import { deleteUniversalFlatEntityFromUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/delete-universal-flat-entity-from-universal-flat-entity-maps-through-mutation-or-throw.util';
import { replaceUniversalFlatEntityInUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/replace-universal-flat-entity-in-universal-flat-entity-maps-through-mutation-or-throw.util';
import { resetUniversalFlatEntityForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { flatEntityDeletedCreatedUpdatedMatrixDispatcher } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/universal-flat-entity-deleted-created-updated-matrix-dispatcher.util';
import { getMetadataEmptyWorkspaceMigrationActionRecord } from 'src/engine/workspace-manager/workspace-migration/utils/get-metadata-empty-workspace-migration-action-record.util';
import { shouldInferDeletionFromMissingEntities } from 'src/engine/workspace-manager/workspace-migration/utils/should-infer-deletion-from-missing-entities.util';
import { topologicallySortUniversalFlatEntitiesForSelfReferentialFks } from 'src/engine/workspace-manager/workspace-migration/utils/topologically-sort-universal-flat-entities-for-self-referential-fks.util';
import { type WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { FailedFlatEntityValidateAndBuild } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/failed-flat-entity-validate-and-build.type';
import { SuccessfulFlatEntityValidateAndBuild } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/successful-flat-entity-validate-and-build.type';
import { type FlatEntityCreationValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-creation-validation-args.type';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { UniversalFlatEntityValidationReturnType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-result.type';
import { AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

export type ValidateAndBuildArgs<T extends AllMetadataName> = {
  buildOptions: WorkspaceMigrationValidationBuildOptions;
  dependencyOptimisticFlatEntityMaps: AllUniversalFlatEntityMaps;
  failedUniversalIdentifiers: ReadonlySet<string>;
  workspaceId: string;
  additionalCacheDataMaps: WorkspaceMigrationBuilderAdditionalCacheDataMaps;
} & FromTo<MetadataUniversalFlatEntityMaps<T>>;

export type ValidateAndBuildReturnType<T extends AllMetadataName> = Promise<
  SuccessfulFlatEntityValidateAndBuild<T> | FailedFlatEntityValidateAndBuild<T>
>;

export abstract class WorkspaceEntityMigrationBuilderService<
  T extends AllMetadataName,
> {
  @Inject(LoggerService)
  protected readonly logger: LoggerService;

  @Inject(MetricsService)
  protected readonly metricsService: MetricsService;

  private metadataName: T;

  constructor(metadataName: T) {
    this.metadataName = metadataName;
  }

  public async validateAndBuild({
    buildOptions,
    dependencyOptimisticFlatEntityMaps:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    failedUniversalIdentifiers,
    from: fromFlatEntityMaps,
    to: toFlatEntityMaps,
    additionalCacheDataMaps,
    workspaceId,
  }: ValidateAndBuildArgs<T>): ValidateAndBuildReturnType<T> {
    this.logger.perfTime(
      `EntityBuilder ${this.metadataName}`,
      'validateAndBuild',
    );
    this.logger.perfTime(
      `EntityBuilder ${this.metadataName}`,
      'matrix computation',
    );

    const validateAndBuildStart = performance.now();
    const matrixComputationStart = performance.now();

    const fromFlatEntities = Object.values(
      fromFlatEntityMaps.byUniversalIdentifier,
    ).filter(isDefined);
    const toFlatEntities = Object.values(
      toFlatEntityMaps.byUniversalIdentifier,
    ).filter(isDefined);

    const {
      createdFlatEntityMaps,
      deletedFlatEntityMaps,
      updatedFlatEntityMaps,
      notVisibleToCallerFlatEntityMaps,
    } = flatEntityDeletedCreatedUpdatedMatrixDispatcher<T>({
      from: fromFlatEntities,
      to: toFlatEntities,
      metadataName: this.metadataName,
      buildOptions,
      allUniversalFlatEntityMaps:
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
      metadataShareCacheDataMaps: additionalCacheDataMaps,
    });

    this.logger.perfTimeEnd(
      `EntityBuilder ${this.metadataName}`,
      'matrix computation',
    );
    this.logger.perfTime(
      `EntityBuilder ${this.metadataName}`,
      'entity processing',
    );

    this.recordBuildEntityPhaseMetric({
      phase: 'matrix-computation',
      startedAt: matrixComputationStart,
    });

    const flatEntityMapsKey = getMetadataFlatEntityMapsKey(this.metadataName);
    const actionsResult = getMetadataEmptyWorkspaceMigrationActionRecord(
      this.metadataName,
    );
    const allValidationResult: FailedFlatEntityValidateAndBuild<T>['errors'] =
      [];

    this.logger.perfTime(
      `EntityBuilder ${this.metadataName}`,
      'deletion validation',
    );

    const deletionValidationStart = performance.now();

    const remainingFlatEntityMapsToDelete = structuredClone(
      deletedFlatEntityMaps,
    );

    const universalIdentifiersToDelete = shouldInferDeletionFromMissingEntities(
      {
        buildOptions,
        metadataName: this.metadataName,
      },
    )
      ? Object.keys(deletedFlatEntityMaps.byUniversalIdentifier)
      : [];

    for (const universalIdentifierToDelete of universalIdentifiersToDelete) {
      deleteUniversalFlatEntityFromUniversalFlatEntityMapsThroughMutationOrThrow(
        {
          universalIdentifierToDelete,
          universalFlatEntityMapsToMutate: remainingFlatEntityMapsToDelete,
        },
      );

      const universalFlatEntityToDelete =
        findFlatEntityByUniversalIdentifierOrThrow({
          universalIdentifier: universalIdentifierToDelete,
          flatEntityMaps: deletedFlatEntityMaps,
        });

      const privatableEntityVisibilityFailure =
        this.getPrivatableEntityVisibilityFailure({
          type: 'delete',
          universalIdentifier: universalIdentifierToDelete,
          universalFlatEntities: [universalFlatEntityToDelete],
          buildOptions,
          optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
          additionalCacheDataMaps,
        });

      if (isDefined(privatableEntityVisibilityFailure)) {
        allValidationResult.push(privatableEntityVisibilityFailure);
        continue;
      }

      const validationResult = await this.validateFlatEntityDeletion({
        flatEntityToValidate: universalFlatEntityToDelete,
        workspaceId,
        remainingFlatEntityMapsToValidate: remainingFlatEntityMapsToDelete,
        buildOptions,
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
        additionalCacheDataMaps,
      });

      if (validationResult.status === 'fail') {
        allValidationResult.push(validationResult);
        continue;
      }

      deleteUniversalFlatEntityFromUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow(
        {
          universalFlatEntity: universalFlatEntityToDelete,
          universalFlatEntityAndRelatedMapsToMutate:
            optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
          metadataName: this.metadataName,
        },
      );

      const universalFlatEntityToDeletePayload =
        deleteFlatEntityForeignKeyAggregators({
          metadataName: this.metadataName,
          universalFlatEntity: universalFlatEntityToDelete,
        });

      actionsResult.delete.push(
        ...(Array.isArray(validationResult.action)
          ? validationResult.action
          : [validationResult.action]
        ).map((action) => ({
          ...action,
          flatEntity: universalFlatEntityToDeletePayload,
        })),
      );
    }

    this.logger.perfTimeEnd(
      `EntityBuilder ${this.metadataName}`,
      'deletion validation',
    );
    this.logger.perfTime(
      `EntityBuilder ${this.metadataName}`,
      'creation validation',
    );

    this.recordBuildEntityPhaseMetric({
      phase: 'deletion-validation',
      startedAt: deletionValidationStart,
    });

    const creationValidationStart = performance.now();

    const finalFlatEntityMaps: MetadataUniversalFlatEntityMaps<T> = {
      byUniversalIdentifier: {
        ...optimisticFlatEntityMapsAndRelatedFlatEntityMaps[flatEntityMapsKey]
          .byUniversalIdentifier,
        ...toFlatEntityMaps.byUniversalIdentifier,
      },
    };

    const remainingFlatEntityMapsToCreate = structuredClone(
      createdFlatEntityMaps,
    );

    const sortedCreateUniversalIdentifiers =
      topologicallySortUniversalFlatEntitiesForSelfReferentialFks({
        metadataName: this.metadataName,
        universalFlatEntityMaps: createdFlatEntityMaps,
      });

    for (const flatEntityToCreateUniversalIdentifier of sortedCreateUniversalIdentifiers) {
      const rawUniversalflatEntityToCreate =
        findFlatEntityByUniversalIdentifierOrThrow({
          universalIdentifier: flatEntityToCreateUniversalIdentifier,
          flatEntityMaps: createdFlatEntityMaps,
        });

      const universalFlatEntityToCreate = assignPrivatableEntityCreatorOnCreate(
        {
          metadataName: this.metadataName,
          universalFlatEntity: resetUniversalFlatEntityForeignKeyAggregators({
            metadataName: this.metadataName,
            universalFlatEntity: rawUniversalflatEntityToCreate,
          }),
          authContext: buildOptions.authContext,
        },
      );

      const universalIdentifierToDelete =
        universalFlatEntityToCreate.universalIdentifier;

      deleteUniversalFlatEntityFromUniversalFlatEntityMapsThroughMutationOrThrow(
        {
          universalIdentifierToDelete,
          universalFlatEntityMapsToMutate: remainingFlatEntityMapsToCreate,
        },
      );

      if (
        this.isDerivedFromFailedFlatEntity({
          universalFlatEntity: universalFlatEntityToCreate,
          failedUniversalIdentifiers,
        })
      ) {
        continue;
      }

      const privatableEntityVisibilityFailure =
        this.getPrivatableEntityVisibilityFailure({
          type: 'create',
          universalIdentifier: universalIdentifierToDelete,
          universalFlatEntities: [universalFlatEntityToCreate],
          buildOptions,
          optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
          additionalCacheDataMaps,
        });

      if (isDefined(privatableEntityVisibilityFailure)) {
        allValidationResult.push(privatableEntityVisibilityFailure);
        continue;
      }

      const validationResult = await this.innerValidateFlatEntityCreation({
        finalFlatEntityMaps,
        additionalCacheDataMaps,
        flatEntityToValidate: universalFlatEntityToCreate,
        workspaceId,
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
        remainingFlatEntityMapsToValidate: remainingFlatEntityMapsToCreate,
        buildOptions,
      });

      if (validationResult.status === 'fail') {
        allValidationResult.push(validationResult);
        continue;
      }

      addUniversalFlatEntityToUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow(
        {
          universalFlatEntity: universalFlatEntityToCreate,
          universalFlatEntityAndRelatedMapsToMutate:
            optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
          metadataName: this.metadataName,
        },
      );

      const formattedNewCreateAction: AllUniversalWorkspaceMigrationAction<
        'create',
        typeof this.metadataName
      > = {
        ...validationResult.action,
        flatEntities: validationResult.action.flatEntities.map(
          (universalFlatEntity) =>
            deleteUniversalFlatEntityForeignKeyAggregators({
              metadataName: this.metadataName,
              universalFlatEntity: universalFlatEntity as MetadataFlatEntity<T>,
            }),
        ),
      };

      actionsResult.create.push(formattedNewCreateAction);
    }

    this.logger.perfTimeEnd(
      `EntityBuilder ${this.metadataName}`,
      'creation validation',
    );
    this.logger.perfTime(
      `EntityBuilder ${this.metadataName}`,
      'update validation',
    );

    this.recordBuildEntityPhaseMetric({
      phase: 'creation-validation',
      startedAt: creationValidationStart,
    });

    const updateValidationStart = performance.now();

    for (const universalIdentifier of Object.keys(
      notVisibleToCallerFlatEntityMaps.byUniversalIdentifier,
    )) {
      allValidationResult.push(
        this.buildPrivatableEntityNotFoundFailure({
          type: 'update',
          universalIdentifier,
        }),
      );
    }

    for (const flatEntityToUpdateUniversalIdentifier in updatedFlatEntityMaps.byUniversalIdentifier) {
      const flatEntityUpdate =
        updatedFlatEntityMaps.byUniversalIdentifier[
          flatEntityToUpdateUniversalIdentifier
        ];

      if (!isDefined(flatEntityUpdate)) {
        throw new FlatEntityMapsException(
          'Could not find flat entity updates in maps dispatcher should never occur',
          FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
        );
      }

      const fromFlatEntity =
        fromFlatEntityMaps.byUniversalIdentifier[
          flatEntityToUpdateUniversalIdentifier
        ];
      const toFlatEntity =
        toFlatEntityMaps.byUniversalIdentifier[
          flatEntityToUpdateUniversalIdentifier
        ];

      if (
        isDefined(toFlatEntity) &&
        this.isDerivedFromFailedFlatEntity({
          universalFlatEntity: toFlatEntity,
          failedUniversalIdentifiers,
        })
      ) {
        continue;
      }

      const validationResult = await this.validateFlatEntityUpdate({
        finalFlatEntityMaps,
        flatEntityUpdate: flatEntityUpdate.update,
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
        workspaceId,
        buildOptions,
        additionalCacheDataMaps,
        universalIdentifier: flatEntityToUpdateUniversalIdentifier,
      });
      const centralizedUpdateErrors = [
        ...this.validateNoNonUpdatablePropertyDivergence(
          flatEntityUpdate.nonUpdatablePropertyDivergences,
        ),
        ...(isDefined(fromFlatEntity)
          ? getPrivatableEntityPrivacyValidationErrors({
              metadataName: this.metadataName,
              fromUniversalFlatEntity: fromFlatEntity,
              toUniversalFlatEntity: {
                ...fromFlatEntity,
                ...flatEntityUpdate.update,
              },
              authContext: buildOptions.authContext,
            })
          : []),
      ];

      if (validationResult.status === 'fail') {
        allValidationResult.push({
          ...validationResult,
          errors: [...validationResult.errors, ...centralizedUpdateErrors],
        });
        continue;
      }

      if (centralizedUpdateErrors.length > 0) {
        allValidationResult.push({
          flatEntityMinimalInformation: {
            universalIdentifier: flatEntityToUpdateUniversalIdentifier,
          } as Partial<MetadataFlatEntity<T>>,
          errors: centralizedUpdateErrors,
          metadataName: this.metadataName,
          type: 'update',
        });
        continue;
      }

      const existingFlatEntity = findFlatEntityByUniversalIdentifier<
        MetadataUniversalFlatEntity<T>
      >({
        universalIdentifier: flatEntityToUpdateUniversalIdentifier,
        flatEntityMaps:
          optimisticFlatEntityMapsAndRelatedFlatEntityMaps[flatEntityMapsKey],
      });

      if (!isDefined(existingFlatEntity)) {
        throw new FlatEntityMapsException(
          'Existing flat entity to update post successful validation is not defined, should never occur',
          FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
        );
      }

      const updatedFlatEntity: MetadataUniversalFlatEntity<T> = {
        ...existingFlatEntity,
        ...flatEntityUpdate.update,
      };

      const diff = Object.fromEntries(
        Object.entries(flatEntityUpdate.update).map(([key, after]) => [
          key,
          {
            before:
              existingFlatEntity[key as keyof MetadataUniversalFlatEntity<T>],
            after,
          },
        ]),
      ) as UniversalFlatEntityDiff<T>;

      replaceUniversalFlatEntityInUniversalFlatEntityMapsThroughMutationOrThrow(
        {
          universalFlatEntity: updatedFlatEntity,
          universalFlatEntityMapsToMutate:
            optimisticFlatEntityMapsAndRelatedFlatEntityMaps[flatEntityMapsKey],
        },
      );

      actionsResult.update.push(
        ...(Array.isArray(validationResult.action)
          ? validationResult.action
          : [validationResult.action]
        ).map((action) => ({
          ...action,
          flatEntity: updatedFlatEntity,
          diff,
        })),
      );
    }

    this.logger.perfTimeEnd(
      `EntityBuilder ${this.metadataName}`,
      'update validation',
    );
    this.logger.perfTimeEnd(
      `EntityBuilder ${this.metadataName}`,
      'entity processing',
    );

    this.recordBuildEntityPhaseMetric({
      phase: 'update-validation',
      startedAt: updateValidationStart,
    });

    if (allValidationResult.length > 0) {
      this.recordBuildEntityDurationMetric({
        status: 'fail',
        startedAt: validateAndBuildStart,
      });

      return {
        status: 'fail',
        errors: allValidationResult,
      };
    }

    this.recordBuildEntityDurationMetric({
      status: 'success',
      startedAt: validateAndBuildStart,
    });

    this.logger.perfTimeEnd(
      `EntityBuilder ${this.metadataName}`,
      'validateAndBuild',
    );

    return {
      status: 'success',
      actions: actionsResult,
    };
  }

  // The entities this one is derived from: when one of them failed in the build, its failure is the one to report
  protected getSourceUniversalIdentifiers(
    _universalFlatEntity: MetadataUniversalFlatEntity<T>,
  ): string[] {
    return [];
  }

  private isDerivedFromFailedFlatEntity({
    universalFlatEntity,
    failedUniversalIdentifiers,
  }: {
    universalFlatEntity: MetadataUniversalFlatEntity<T>;
    failedUniversalIdentifiers: ReadonlySet<string>;
  }): boolean {
    return this.getSourceUniversalIdentifiers(universalFlatEntity).some(
      (sourceUniversalIdentifier) =>
        failedUniversalIdentifiers.has(sourceUniversalIdentifier),
    );
  }

  private recordBuildEntityDurationMetric({
    status,
    startedAt,
  }: {
    status: 'success' | 'fail';
    startedAt: number;
  }): void {
    this.metricsService.recordHistogram({
      key: MetricsKeys.WorkspaceMigrationBuildEntityDurationMs,
      value: performance.now() - startedAt,
      unit: 'ms',
      attributes: { metadataName: this.metadataName, status },
      bucketBoundaries: WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES,
    });
  }

  private recordBuildEntityPhaseMetric({
    phase,
    startedAt,
  }: {
    phase:
      | 'matrix-computation'
      | 'deletion-validation'
      | 'creation-validation'
      | 'update-validation';
    startedAt: number;
  }): void {
    this.metricsService.recordHistogram({
      key: MetricsKeys.WorkspaceMigrationBuildEntityPhaseDurationMs,
      value: performance.now() - startedAt,
      unit: 'ms',
      attributes: { metadataName: this.metadataName, phase },
      bucketBoundaries: WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES,
    });
  }

  private getPrivatableEntityVisibilityFailure({
    type,
    universalIdentifier,
    universalFlatEntities,
    buildOptions,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    additionalCacheDataMaps,
  }: {
    type: WorkspaceMigrationActionType;
    universalIdentifier: string;
    universalFlatEntities: MetadataUniversalFlatEntity<T>[];
    buildOptions: WorkspaceMigrationValidationBuildOptions;
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: AllUniversalFlatEntityMaps;
    additionalCacheDataMaps: WorkspaceMigrationBuilderAdditionalCacheDataMaps;
  }): FailedFlatEntityValidateAndBuild<T>['errors'][number] | undefined {
    // Engine cascades reach rows on views the caller cannot see, such as sorts on a deleted field
    const isCascadeDeletion =
      type === 'delete' &&
      isDefined(
        buildOptions.cascadeDeletionParentByUniversalIdentifier?.[
          universalIdentifier
        ],
      );

    if (
      buildOptions.isSystemBuild ||
      isCascadeDeletion ||
      universalFlatEntities.every((universalFlatEntity) =>
        isUniversalFlatEntityVisibleToCaller({
          metadataName: this.metadataName,
          universalFlatEntity,
          allUniversalFlatEntityMaps:
            optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
          authContext: buildOptions.authContext,
          metadataShareCacheDataMaps: additionalCacheDataMaps,
        }),
      )
    ) {
      return undefined;
    }

    return this.buildPrivatableEntityNotFoundFailure({
      type,
      universalIdentifier,
    });
  }

  private buildPrivatableEntityNotFoundFailure({
    type,
    universalIdentifier,
  }: {
    type: WorkspaceMigrationActionType;
    universalIdentifier: string;
  }): FailedFlatEntityValidateAndBuild<T>['errors'][number] {
    return {
      type,
      metadataName: this.metadataName,
      errors: [
        {
          code: PRIVATABLE_ENTITY_NOT_FOUND_CODE,
          message: `${this.metadataName} ${universalIdentifier} not found`,
          userFriendlyMessage: msg`Not found`,
        },
      ],
      flatEntityMinimalInformation: {
        universalIdentifier,
      } as Partial<MetadataFlatEntity<T>>,
    };
  }

  private validateNoNonUpdatablePropertyDivergence(
    nonUpdatablePropertyDivergences: string[],
  ): FlatEntityValidationError[] {
    return nonUpdatablePropertyDivergences.map((property) => ({
      code: 'NON_UPDATABLE_PROPERTY_DIVERGENCE',
      message: `${this.metadataName} property "${property}" cannot be updated`,
      userFriendlyMessage: msg`Property ${property} cannot be updated`,
    }));
  }

  private validateUniversalIdentifier({
    flatEntityToValidate: { universalIdentifier },
  }: UniversalFlatEntityValidationArgs<T>): FlatEntityValidationError[] {
    if (!isValidUniversalIdentifier(universalIdentifier)) {
      return [
        {
          code: FlatEntityMapsExceptionCode.ENTITY_MALFORMED,
          message: `Invalid universalIdentifier: "${universalIdentifier}" is not a valid UUID, uuid version should be greater than ${MINIMUM_UNIVERSAL_IDENTIFIER_UUID_VERSION}`,
          value: universalIdentifier,
        },
      ];
    }

    if (universalIdentifier !== universalIdentifier.toLowerCase()) {
      return [
        {
          code: FlatEntityMapsExceptionCode.ENTITY_MALFORMED,
          message: `Invalid universalIdentifier: "${universalIdentifier}" must be lowercase`,
          value: universalIdentifier,
        },
      ];
    }

    return [];
  }

  private validateUniversalIdentifierNotAlreadyInCurrentMetadataMaps({
    universalIdentifier,
    universalFlatEntityMaps,
  }: {
    universalFlatEntityMaps: UniversalFlatEntityMaps<
      MetadataFlatEntity<typeof this.metadataName>
    >;
    universalIdentifier: string;
  }): FlatEntityValidationError[] {
    const existingEntity = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: universalFlatEntityMaps,
      universalIdentifier,
    });

    if (isDefined(existingEntity)) {
      return [
        {
          code: FlatEntityMapsExceptionCode.ENTITY_ALREADY_EXISTS,
          message: `Cannot create ${this.metadataName}: universalIdentifier "${universalIdentifier}" already exists in ${this.metadataName} maps from application "${existingEntity.applicationUniversalIdentifier}"`,
        },
      ];
    }

    return [];
  }

  private async innerValidateFlatEntityCreation(
    args: FlatEntityCreationValidationArgs<T>,
  ): Promise<UniversalFlatEntityValidationReturnType<T, 'create'>> {
    const uuidValidationResult = this.validateUniversalIdentifier(args);
    const perTypeExistenceResult =
      this.validateUniversalIdentifierNotAlreadyInCurrentMetadataMaps({
        universalIdentifier: args.flatEntityToValidate.universalIdentifier,
        universalFlatEntityMaps:
          args.optimisticFlatEntityMapsAndRelatedFlatEntityMaps[
            getMetadataFlatEntityMapsKey(this.metadataName)
          ],
      });

    const privacyErrors = getPrivatableEntityPrivacyValidationErrors({
      metadataName: this.metadataName,
      toUniversalFlatEntity: args.flatEntityToValidate,
      authContext: args.buildOptions.authContext,
    });

    const centralizedErrors = [
      ...uuidValidationResult,
      ...perTypeExistenceResult,
      ...privacyErrors,
    ];

    const result = await this.validateFlatEntityCreation(args);

    if (result.status === 'fail') {
      return {
        ...result,
        errors: [...result.errors, ...centralizedErrors],
      };
    }

    if (result.status === 'success' && centralizedErrors.length > 0) {
      return {
        status: 'fail',
        flatEntityMinimalInformation: {
          universalIdentifier: args.flatEntityToValidate.universalIdentifier,
        } as Partial<MetadataFlatEntity<T>>,
        errors: centralizedErrors,
        metadataName: this.metadataName,
        type: 'create',
      };
    }

    return result;
  }

  protected abstract validateFlatEntityCreation(
    args: FlatEntityCreationValidationArgs<T>,
  ):
    | UniversalFlatEntityValidationReturnType<T, 'create'>
    | Promise<UniversalFlatEntityValidationReturnType<T, 'create'>>;

  protected abstract validateFlatEntityDeletion(
    args: UniversalFlatEntityValidationArgs<T>,
  ):
    | UniversalFlatEntityValidationReturnType<T, 'delete'>
    | Promise<UniversalFlatEntityValidationReturnType<T, 'delete'>>;

  protected abstract validateFlatEntityUpdate(
    args: FlatEntityUpdateValidationArgs<T>,
  ):
    | UniversalFlatEntityValidationReturnType<T, 'update'>
    | Promise<UniversalFlatEntityValidationReturnType<T, 'update'>>;
}
