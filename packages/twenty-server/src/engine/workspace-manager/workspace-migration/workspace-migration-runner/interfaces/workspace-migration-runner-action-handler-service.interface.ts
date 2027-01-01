import { Inject, SetMetadata } from '@nestjs/common';

import chunk from 'lodash.chunk';
import { AllMetadataName } from 'twenty-shared/metadata';
import { QueryRunner } from 'typeorm';
import { type QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { v7 } from 'uuid';

import { LoggerService } from 'src/engine/core-modules/logger/logger.service';
import { WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/workspace-migration-duration-ms-bucket-boundaries.constant';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { METADATA_NAMES_WITH_AGGREGATED_CREATE_ACTIONS } from 'src/engine/workspace-manager/workspace-migration/constant/metadata-names-with-aggregated-create-actions.constant';
import { WorkspaceMigrationRunnerEntityTranspilationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-runner-entity-transpilation.error';
import { CREATE_ACTION_INSERT_CHUNK_SIZE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/create-action-insert-chunk-size.constant';
import { ALL_METADATA_ENTITY_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-entity-by-metadata-name.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { MetadataRelatedFlatEntityMapsKeys } from 'src/engine/metadata-modules/flat-entity/types/metadata-related-flat-entity-maps-keys.type';
import { MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { UniversalFlatEntityUpdate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-update.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import { resolveUniversalUpdateRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-update-relation-identifiers-to-ids.util';
import { getFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-flat-entity-empty-foreign-key-aggregators.util';
import { transpileUniversalProperties } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/transpile-universal-properties.util';
import { sanitizeUniversalFlatEntityUpdate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/sanitize-universal-flat-entity-update.util';
import {
  buildActionHandlerKey,
  type AllFlatWorkspaceMigrationAction,
  type AllUniversalWorkspaceMigrationAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WORKSPACE_MIGRATION_ACTION_HANDLER_METADATA_KEY } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/workspace-migration-action-handler-metadata-key.constant';
import {
  WorkspaceMigrationRunnerException,
  WorkspaceMigrationRunnerExceptionCode,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-runner.exception';
import { type DeferredWorkspaceOperation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';
import {
  WorkspaceMigrationActionRunnerContext,
  type WorkspaceMigrationActionRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { deriveMetadataEventsFromCreateAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/derive-metadata-events-from-create-action.util';
import { deriveMetadataEventsFromDeleteAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/derive-metadata-events-from-delete-action.util';
import { deriveMetadataEventsFromUpdateAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/derive-metadata-events-from-update-action.util';
import { flatEntityToScalarFlatEntity } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/flat-entity-to-scalar-flat-entity.util';
import { optimisticallyApplyCreateActionOnAllFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/optimistically-apply-create-action-on-all-flat-entity-maps.util';
import { optimisticallyApplyDeleteActionOnAllFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/optimistically-apply-delete-action-on-all-flat-entity-maps.util';
import { optimisticallyApplyUpdateActionOnAllFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/optimistically-apply-update-action-on-all-flat-entity-maps.util';

type FlatActionWithAllFlatEntityMapsArgs<
  TFlatAction extends AllFlatWorkspaceMigrationAction,
> = {
  flatAction: TFlatAction;
  allFlatEntityMaps: AllFlatEntityMaps;
};

export type ActionHandlerExecuteResult<TMetadataName extends AllMetadataName> =
  {
    partialOptimisticCache: Pick<
      AllFlatEntityMaps,
      | MetadataRelatedFlatEntityMapsKeys<TMetadataName>
      | MetadataToFlatEntityMapsKey<TMetadataName>
    >;
    metadataEvents: MetadataEvent[];
    deferredOperations: DeferredWorkspaceOperation[];
  };

export class BaseWorkspaceMigrationRunnerActionHandlerService<
  TActionType extends WorkspaceMigrationActionType,
  TMetadataName extends AllMetadataName,
  TUniversalAction extends // TODO create abstracted type utils
    AllUniversalWorkspaceMigrationAction = AllUniversalWorkspaceMigrationAction<
    TActionType,
    TMetadataName
  >,
  TFlatAction extends AllFlatWorkspaceMigrationAction =
    AllFlatWorkspaceMigrationAction<TActionType, TMetadataName>,
> {
  public actionType: TActionType;
  public metadataName: TMetadataName;

  protected get maxEntityCountPerCreateAction(): number {
    return METADATA_NAMES_WITH_AGGREGATED_CREATE_ACTIONS.some(
      (metadataName) => metadataName === this.metadataName,
    )
      ? Number.POSITIVE_INFINITY
      : 1;
  }

  @Inject(LoggerService)
  protected readonly logger: LoggerService;

  @Inject(MetricsService)
  protected readonly metricsService: MetricsService;

  public async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
  ): Promise<TFlatAction> {
    const { action } = context;

    switch (action.type) {
      case 'create':
        return {
          ...action,
          flatEntities: await this.transpileUniversalFlatEntities({
            ...context,
            action,
          }),
        } as unknown as TFlatAction;
      case 'update':
        return {
          type: 'update',
          metadataName: this.metadataName,
          entityId: this.findFlatEntityIdOrThrow({
            universalIdentifier: action.universalIdentifier,
            allFlatEntityMaps: context.allFlatEntityMaps,
          }),
          update: transpileUniversalProperties({
            metadataName: this.metadataName,
            properties: resolveUniversalUpdateRelationIdentifiersToIds({
              metadataName: action.metadataName,
              universalUpdate: action.update,
              allFlatEntityMaps: context.allFlatEntityMaps,
            }),
            allFlatEntityMaps: context.allFlatEntityMaps,
          }),
        } as unknown as TFlatAction;
      case 'delete':
        return {
          type: 'delete',
          metadataName: this.metadataName,
          entityId: this.findFlatEntityIdOrThrow({
            universalIdentifier: action.universalIdentifier,
            allFlatEntityMaps: context.allFlatEntityMaps,
          }),
        } as unknown as TFlatAction;
    }
  }

  private findFlatEntityIdOrThrow({
    universalIdentifier,
    allFlatEntityMaps,
  }: {
    universalIdentifier: string;
    allFlatEntityMaps: AllFlatEntityMaps;
  }): string {
    return findFlatEntityByUniversalIdentifierOrThrow<
      MetadataFlatEntity<AllMetadataName>
    >({
      flatEntityMaps:
        allFlatEntityMaps[getMetadataFlatEntityMapsKey(this.metadataName)],
      universalIdentifier,
    }).id;
  }

  private async transpileUniversalFlatEntities({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
    preallocatedIdByUniversalIdentifierByMetadataName,
  }: WorkspaceMigrationActionRunnerArgs<
    AllUniversalWorkspaceMigrationAction<'create'>
  >): Promise<MetadataFlatEntity<TMetadataName>[]> {
    const preallocatedIdByUniversalIdentifier: Record<string, string> =
      preallocatedIdByUniversalIdentifierByMetadataName?.[this.metadataName] ??
      {};
    const idByUniversalIdentifier = Object.fromEntries(
      action.flatEntities.map(({ universalIdentifier }) => [
        universalIdentifier,
        action.createdEntityIdByUniversalIdentifier?.[universalIdentifier] ??
          v7(),
      ]),
    );
    const isEveryIdPreallocated = Object.entries(idByUniversalIdentifier).every(
      ([universalIdentifier, id]) =>
        preallocatedIdByUniversalIdentifier[universalIdentifier] === id,
    );
    // Entities of one batch can reference each other before reaching the maps.
    // Copying the ids of the whole migration for each action would be quadratic.
    const knownIdByUniversalIdentifierByMetadataName = isEveryIdPreallocated
      ? preallocatedIdByUniversalIdentifierByMetadataName
      : {
          ...preallocatedIdByUniversalIdentifierByMetadataName,
          [this.metadataName]: {
            ...preallocatedIdByUniversalIdentifier,
            ...idByUniversalIdentifier,
          },
        };
    const flatEntities: MetadataFlatEntity<TMetadataName>[] = [];

    for (const universalFlatEntity of action.flatEntities) {
      try {
        flatEntities.push({
          ...universalFlatEntity,
          ...transpileUniversalProperties({
            metadataName: this.metadataName,
            properties: universalFlatEntity,
            allFlatEntityMaps,
          }),
          ...resolveUniversalRelationIdentifiersToIds({
            metadataName: action.metadataName,
            universalForeignKeyValues: universalFlatEntity as Record<
              string,
              string | null | undefined
            >,
            flatEntityMaps: allFlatEntityMaps,
            preallocatedIdByUniversalIdentifierByMetadataName:
              knownIdByUniversalIdentifierByMetadataName,
          }),
          ...(await this.resolveAdditionalProperties(
            universalFlatEntity as MetadataUniversalFlatEntity<TMetadataName>,
            workspaceId,
          )),
          ...getFlatEntityEmptyForeignKeyAggregators(this.metadataName),
          applicationId: flatApplication.id,
          id: idByUniversalIdentifier[universalFlatEntity.universalIdentifier],
          workspaceId,
        } as unknown as MetadataFlatEntity<TMetadataName>);
      } catch (error) {
        throw new WorkspaceMigrationRunnerEntityTranspilationError({
          universalIdentifier: universalFlatEntity.universalIdentifier,
          transpilationError: error,
        });
      }
    }

    return flatEntities;
  }

  // For the properties of a created entity that its relations and universal properties do not give
  protected async resolveAdditionalProperties(
    _universalFlatEntity: MetadataUniversalFlatEntity<TMetadataName>,
    _workspaceId: string,
  ): Promise<Partial<MetadataFlatEntity<TMetadataName>>> {
    return {};
  }

  protected async insertFlatEntitiesInRepository({
    flatEntities,
    queryRunner,
  }: {
    queryRunner: QueryRunner;
    flatEntities: MetadataFlatEntity<TMetadataName>[];
  }) {
    const metadataEntity =
      ALL_METADATA_ENTITY_BY_METADATA_NAME[this.metadataName];
    const repository = queryRunner.manager.getRepository(metadataEntity);
    const scalarFlatEntities = flatEntities.map((flatEntity) =>
      flatEntityToScalarFlatEntity({
        flatEntity,
        metadataName: this.metadataName,
      }),
    );

    for (const scalarFlatEntitiesChunk of chunk(
      scalarFlatEntities,
      CREATE_ACTION_INSERT_CHUNK_SIZE,
    )) {
      await repository.insert(scalarFlatEntitiesChunk);
    }
  }

  protected transpileUniversalFlatEntitiesOrThrow<
    TUniversalFlatEntity extends { universalIdentifier: string },
    TFlatEntity,
  >({
    universalFlatEntities,
    transpileUniversalFlatEntity,
  }: {
    universalFlatEntities: TUniversalFlatEntity[];
    transpileUniversalFlatEntity: (
      universalFlatEntity: TUniversalFlatEntity,
    ) => TFlatEntity;
  }): TFlatEntity[] {
    return universalFlatEntities.map((universalFlatEntity) => {
      try {
        return transpileUniversalFlatEntity(universalFlatEntity);
      } catch (error) {
        throw new WorkspaceMigrationRunnerEntityTranspilationError({
          universalIdentifier: universalFlatEntity.universalIdentifier,
          transpilationError: error,
        });
      }
    });
  }

  async executeForMetadata({
    flatAction,
    queryRunner,
    workspaceId,
  }: WorkspaceMigrationActionRunnerContext<TFlatAction>): Promise<void> {
    const repository = queryRunner.manager.getRepository<
      SyncableEntity & { id: string }
    >(ALL_METADATA_ENTITY_BY_METADATA_NAME[this.metadataName]);

    switch (flatAction.type) {
      case 'create':
        await this.insertFlatEntitiesInRepository({
          queryRunner,
          flatEntities:
            flatAction.flatEntities as MetadataFlatEntity<TMetadataName>[],
        });
        break;
      case 'update':
        await repository.update(
          { id: flatAction.entityId, workspaceId },
          flatAction.update as QueryDeepPartialEntity<SyncableEntity>,
        );
        break;
      case 'delete':
        await repository.delete({ id: flatAction.entityId, workspaceId });
        break;
    }
  }

  executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<TFlatAction>,
  ): Promise<void> {
    return Promise.resolve();
  }

  protected getDeferredOperations(
    _context: WorkspaceMigrationActionRunnerContext<TFlatAction>,
  ): DeferredWorkspaceOperation[] {
    return [];
  }

  private optimisticallyApplyActionOnAllFlatEntityMaps({
    flatAction,
    allFlatEntityMaps,
  }: FlatActionWithAllFlatEntityMapsArgs<TFlatAction>): Pick<
    AllFlatEntityMaps,
    | MetadataRelatedFlatEntityMapsKeys<TMetadataName>
    | MetadataToFlatEntityMapsKey<TMetadataName>
  > {
    switch (flatAction.type) {
      case 'create': {
        return optimisticallyApplyCreateActionOnAllFlatEntityMaps({
          flatAction,
          allFlatEntityMaps,
        });
      }
      case 'delete': {
        return optimisticallyApplyDeleteActionOnAllFlatEntityMaps({
          flatAction,
          allFlatEntityMaps,
        });
      }
      case 'update': {
        return optimisticallyApplyUpdateActionOnAllFlatEntityMaps({
          flatAction,
          allFlatEntityMaps,
        });
      }
    }
  }

  private deriveMetadataEventsFromFlatAction({
    flatAction,
    allFlatEntityMaps,
  }: FlatActionWithAllFlatEntityMapsArgs<TFlatAction>): MetadataEvent[] {
    switch (flatAction.type) {
      case 'create': {
        return deriveMetadataEventsFromCreateAction(flatAction);
      }
      case 'delete': {
        return deriveMetadataEventsFromDeleteAction({
          flatAction,
          allFlatEntityMaps,
        });
      }
      case 'update': {
        return deriveMetadataEventsFromUpdateAction({
          flatAction,
          allFlatEntityMaps,
        });
      }
    }
  }

  rollbackForMetadata(
    _context: Omit<
      WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
      'queryRunner'
    >,
  ): Promise<void> {
    return Promise.resolve();
  }

  private sanitizeUniversalAction(
    universalAction: TUniversalAction,
  ): TUniversalAction {
    if (universalAction.type === 'update') {
      const sanitizedFlatEntityUpdate = sanitizeUniversalFlatEntityUpdate({
        metadataName: universalAction.metadataName,
        flatEntityUpdate: universalAction.update as UniversalFlatEntityUpdate<
          typeof universalAction.metadataName
        >,
      });

      return {
        ...universalAction,
        update: sanitizedFlatEntityUpdate,
      };
    }

    return universalAction;
  }

  private async transpileUniversalActionToFlatActionOrThrow(
    context: WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
  ): Promise<TFlatAction> {
    try {
      if (
        context.action.type === 'create' &&
        (context.action.flatEntities.length < 1 ||
          context.action.flatEntities.length >
            this.maxEntityCountPerCreateAction)
      ) {
        throw new Error(
          `Create action for '${context.action.metadataName}' must hold between 1 and ${this.maxEntityCountPerCreateAction} entities`,
        );
      }

      const sanitizedUniversalAction = this.sanitizeUniversalAction(
        context.action,
      );

      return await this.transpileUniversalActionToFlatAction({
        ...context,
        action: sanitizedUniversalAction,
      });
    } catch (error) {
      const isEntityTranspilationError =
        error instanceof WorkspaceMigrationRunnerEntityTranspilationError;

      throw new WorkspaceMigrationRunnerException({
        action: context.action,
        errors: {
          actionTranspilation: isEntityTranspilationError
            ? error.transpilationError
            : error,
        },
        failedEntityUniversalIdentifier: isEntityTranspilationError
          ? error.universalIdentifier
          : undefined,
        code: WorkspaceMigrationRunnerExceptionCode.EXECUTION_FAILED,
      });
    }
  }

  async execute(
    context: WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
  ): Promise<ActionHandlerExecuteResult<TMetadataName>> {
    const flatAction =
      await this.transpileUniversalActionToFlatActionOrThrow(context);

    const [metadataResult, workspaceSchemaResult] = await Promise.allSettled([
      this.asyncMethodPerformanceMetricWrapper({
        label: 'executeForMetadata',
        method: async () => this.executeForMetadata({ ...context, flatAction }),
      }),
      this.asyncMethodPerformanceMetricWrapper({
        label: 'executeForWorkspaceSchema',
        method: async () =>
          this.executeForWorkspaceSchema({ ...context, flatAction }),
      }),
    ]);

    const hasMetadataError = metadataResult.status === 'rejected';
    const hasWorkspaceSchemaError = workspaceSchemaResult.status === 'rejected';

    if (hasMetadataError || hasWorkspaceSchemaError) {
      throw new WorkspaceMigrationRunnerException({
        action: context.action,
        errors: {
          ...(hasMetadataError && { metadata: metadataResult.reason }),
          ...(hasWorkspaceSchemaError && {
            workspaceSchema: workspaceSchemaResult.reason,
          }),
        },
        code: WorkspaceMigrationRunnerExceptionCode.EXECUTION_FAILED,
      });
    }

    const metadataEvents = this.deriveMetadataEventsFromFlatAction({
      flatAction,
      allFlatEntityMaps: context.allFlatEntityMaps,
    });

    const deferredOperations = this.getDeferredOperations({
      ...context,
      flatAction,
    });

    const partialOptimisticCache =
      this.optimisticallyApplyActionOnAllFlatEntityMaps({
        flatAction,
        allFlatEntityMaps: context.allFlatEntityMaps,
      });

    return { partialOptimisticCache, metadataEvents, deferredOperations };
  }

  async rollback(
    context: Omit<
      WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
      'queryRunner'
    >,
  ): Promise<void> {
    try {
      await this.rollbackForMetadata(context);
    } catch (error) {
      this.logger.error(
        `Failed to rollback ${context.action.type} action for ${context.action.metadataName}: ${error instanceof Error ? error.message : String(error)}`,
        'BaseWorkspaceMigrationRunnerActionHandlerService',
      );
    }
  }

  private async asyncMethodPerformanceMetricWrapper({
    label,
    method,
  }: {
    label: 'executeForMetadata' | 'executeForWorkspaceSchema';
    method: () => Promise<void>;
  }): Promise<void> {
    const startedAt = performance.now();

    const recordActionDuration = (status: 'success' | 'fail') =>
      this.metricsService.recordHistogram({
        key: MetricsKeys.WorkspaceMigrationActionDurationMs,
        value: performance.now() - startedAt,
        unit: 'ms',
        attributes: {
          actionType: this.actionType,
          metadataName: this.metadataName,
          step: label,
          status,
        },
        bucketBoundaries: WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES,
      });

    this.logger.perfTime(
      'BaseWorkspaceMigrationRunnerActionHandlerService',
      `${this.actionType}_${this.metadataName} ${label}`,
    );

    try {
      await method();
    } catch (error) {
      recordActionDuration('fail');
      throw error;
    }

    this.logger.perfTimeEnd(
      'BaseWorkspaceMigrationRunnerActionHandlerService',
      `${this.actionType}_${this.metadataName} ${label}`,
    );

    recordActionDuration('success');
  }
}

export function WorkspaceMigrationRunnerActionHandler<
  TActionType extends WorkspaceMigrationActionType,
  TMetadataName extends AllMetadataName,
>(
  actionType: TActionType,
  metadataName: TMetadataName,
): typeof BaseWorkspaceMigrationRunnerActionHandlerService<
  TActionType,
  TMetadataName
> {
  class ActionHandlerService extends BaseWorkspaceMigrationRunnerActionHandlerService<
    TActionType,
    TMetadataName
  > {
    actionType = actionType;
    metadataName = metadataName;
  }

  SetMetadata(
    WORKSPACE_MIGRATION_ACTION_HANDLER_METADATA_KEY,
    buildActionHandlerKey(actionType, metadataName),
  )(ActionHandlerService);

  return ActionHandlerService;
}
