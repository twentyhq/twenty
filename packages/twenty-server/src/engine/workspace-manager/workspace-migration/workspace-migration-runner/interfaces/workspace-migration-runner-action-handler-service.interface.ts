import { Inject, SetMetadata } from '@nestjs/common';

import { AllMetadataName } from 'twenty-shared/metadata';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { In, QueryRunner } from 'typeorm';

import { LoggerService } from 'src/engine/core-modules/logger/logger.service';
import { WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/workspace-migration-duration-ms-bucket-boundaries.constant';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { ALL_METADATA_ENTITY_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-entity-by-metadata-name.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { MetadataRelatedFlatEntityMapsKeys } from 'src/engine/metadata-modules/flat-entity/types/metadata-related-flat-entity-maps-keys.type';
import { MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { UniversalFlatEntityUpdate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-update.type';
import { sanitizeUniversalFlatEntityUpdate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/sanitize-universal-flat-entity-update.util';
import { BaseFlatDeleteWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-flat-delete-workspace-migration-action.type';
import {
  buildActionHandlerKey,
  type AllFlatWorkspaceMigrationAction,
  type AllUniversalWorkspaceMigrationAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WORKSPACE_MIGRATION_ACTION_HANDLER_METADATA_KEY } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/workspace-migration-action-handler-metadata-key.constant';
import {
  WorkspaceMigrationRunnerException,
  WorkspaceMigrationRunnerExceptionCode,
  type WorkspaceMigrationRunnerExecutionErrors,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-runner.exception';
import { type DeferredWorkspaceOperation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';
import {
  WorkspaceMigrationActionRunnerContext,
  type WorkspaceMigrationActionsRunnerArgs,
  type WorkspaceMigrationCreateEntityRunnerArgs,
  type WorkspaceMigrationFlatActionRunnerContext,
  type WorkspaceMigrationActionRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { deriveMetadataEventsFromCreateAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/derive-metadata-events-from-create-action.util';
import { deriveMetadataEventsFromDeleteAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/derive-metadata-events-from-delete-action.util';
import { deriveMetadataEventsFromUpdateAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/derive-metadata-events-from-update-action.util';
import { flatEntityToScalarFlatEntity } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/flat-entity-to-scalar-flat-entity.util';
import { formatWorkspaceMigrationRunnerExecutionErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/format-workspace-migration-runner-execution-errors.util';
import { insertInChunks } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/insert-in-chunks.util';
import { optimisticallyApplyCreateActionOnAllFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/optimistically-apply-create-action-on-all-flat-entity-maps.util';
import { optimisticallyApplyDeleteActionOnAllFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/optimistically-apply-delete-action-on-all-flat-entity-maps.util';
import { optimisticallyApplyUpdateActionOnAllFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/optimistically-apply-update-action-on-all-flat-entity-maps.util';

const MAX_UNIVERSAL_IDENTIFIERS_IN_BATCH_FAILURE_MESSAGE = 10;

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

export abstract class BaseWorkspaceMigrationRunnerActionHandlerService<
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

  @Inject(LoggerService)
  protected readonly logger: LoggerService;

  @Inject(MetricsService)
  protected readonly metricsService: MetricsService;

  public async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
  ): Promise<TFlatAction> {
    const { action } = context;

    if (action.type !== 'create') {
      throw new WorkspaceMigrationRunnerException({
        message: `No transpiler for '${action.type}' actions of '${this.metadataName}'`,
        code: WorkspaceMigrationRunnerExceptionCode.INTERNAL_SERVER_ERROR,
      });
    }

    const flatEntities: MetadataFlatEntity<TMetadataName>[] = [];

    for (const universalFlatEntity of action.flatEntities) {
      try {
        flatEntities.push(
          await this.transpileUniversalFlatEntityToFlatEntity({
            ...context,
            universalFlatEntity,
            id:
              action.idByUniversalIdentifier?.[
                universalFlatEntity.universalIdentifier
              ] ?? v4(),
          } as WorkspaceMigrationCreateEntityRunnerArgs<
            Extract<TUniversalAction, { type: 'create' }>
          >),
        );
      } catch (error) {
        throw new WorkspaceMigrationRunnerException({
          action: {
            ...action,
            flatEntities: [universalFlatEntity],
          } as AllUniversalWorkspaceMigrationAction,
          errors: { actionTranspilation: error },
          code: WorkspaceMigrationRunnerExceptionCode.EXECUTION_FAILED,
        });
      }
    }

    return {
      type: 'create',
      metadataName: this.metadataName,
      flatEntities,
    } as TFlatAction;
  }

  protected transpileUniversalFlatEntityToFlatEntity(
    _context: WorkspaceMigrationCreateEntityRunnerArgs<
      Extract<TUniversalAction, { type: 'create' }>
    >,
  ): Promise<MetadataFlatEntity<TMetadataName>> {
    throw new WorkspaceMigrationRunnerException({
      message: `No entity transpiler for '${this.metadataName}'`,
      code: WorkspaceMigrationRunnerExceptionCode.INTERNAL_SERVER_ERROR,
    });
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

    await insertInChunks({ repository, rows: scalarFlatEntities });
  }

  protected transpileUniversalDeleteActionToFlatDeleteAction(
    context: 'delete' extends TActionType
      ? WorkspaceMigrationActionRunnerArgs<
          AllUniversalWorkspaceMigrationAction<'delete'>
        >
      : never,
  ): BaseFlatDeleteWorkspaceMigrationAction<TMetadataName> {
    const { action, allFlatEntityMaps } = context;

    const flatEntityMaps = allFlatEntityMaps[
      getMetadataFlatEntityMapsKey(action.metadataName)
    ] as FlatEntityMaps<MetadataFlatEntity<typeof action.metadataName>>;

    const flatEntity = findFlatEntityByUniversalIdentifierOrThrow({
      flatEntityMaps,
      universalIdentifier: action.universalIdentifier,
    });

    return {
      type: 'delete',
      metadataName: this.metadataName,
      entityId: flatEntity.id,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<TFlatAction>,
  ): Promise<void> {
    const { flatActions, queryRunner, workspaceId } = context;
    const repository = queryRunner.manager.getRepository(
      ALL_METADATA_ENTITY_BY_METADATA_NAME[this.metadataName],
    );

    for (const flatAction of flatActions) {
      switch (flatAction.type) {
        case 'create': {
          break;
        }
        case 'update': {
          await repository.update(
            { id: flatAction.entityId, workspaceId },
            flatAction.update as Parameters<typeof repository.update>[1],
          );
          break;
        }
        case 'delete': {
          break;
        }
      }
    }

    const deletedEntityIds = flatActions.flatMap((flatAction) =>
      flatAction.type === 'delete' ? [flatAction.entityId] : [],
    );

    if (isNonEmptyArray(deletedEntityIds)) {
      await repository.delete({ id: In(deletedEntityIds), workspaceId });
    }

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatActions.flatMap((flatAction) =>
        flatAction.type === 'create'
          ? (flatAction.flatEntities as MetadataFlatEntity<TMetadataName>[])
          : [],
      ),
    });
  }

  executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<TFlatAction>,
  ): Promise<void> {
    return Promise.resolve();
  }

  protected getDeferredOperations(
    _context: WorkspaceMigrationFlatActionRunnerContext<TFlatAction>,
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
      const sanitizedUniversalAction = this.sanitizeUniversalAction(
        context.action,
      );

      return await this.transpileUniversalActionToFlatAction({
        ...context,
        action: sanitizedUniversalAction,
      });
    } catch (error) {
      if (error instanceof WorkspaceMigrationRunnerException) {
        throw error;
      }

      throw new WorkspaceMigrationRunnerException({
        action: context.action,
        errors: {
          actionTranspilation: error,
        },
        code: WorkspaceMigrationRunnerExceptionCode.EXECUTION_FAILED,
      });
    }
  }

  async execute(
    context: WorkspaceMigrationActionsRunnerArgs<TUniversalAction>,
  ): Promise<ActionHandlerExecuteResult<TMetadataName>> {
    const { actions, ...actionContext } = context;
    const flatActions: TFlatAction[] = [];
    const metadataEvents: MetadataEvent[] = [];
    const deferredOperations: DeferredWorkspaceOperation[] = [];
    let partialOptimisticCache =
      {} as ActionHandlerExecuteResult<TMetadataName>['partialOptimisticCache'];

    const applyFlatAction = (flatAction: TFlatAction) => {
      metadataEvents.push(
        ...this.deriveMetadataEventsFromFlatAction({
          flatAction,
          allFlatEntityMaps: context.allFlatEntityMaps,
        }),
      );

      deferredOperations.push(
        ...this.getDeferredOperations({ ...actionContext, flatAction }),
      );

      partialOptimisticCache = {
        ...partialOptimisticCache,
        ...this.optimisticallyApplyActionOnAllFlatEntityMaps({
          flatAction,
          allFlatEntityMaps: context.allFlatEntityMaps,
        }),
      };
    };

    for (const action of actions) {
      const flatAction = await this.transpileUniversalActionToFlatActionOrThrow(
        { ...actionContext, action },
      );

      flatActions.push(flatAction);

      if (flatAction.type === 'create') {
        applyFlatAction(flatAction);
      }
    }

    await this.executeHooksOrThrow({
      actions,
      executeForMetadata: () =>
        this.executeForMetadata({ ...actionContext, flatActions }),
      executeForWorkspaceSchema: () =>
        this.executeForWorkspaceSchema({ ...actionContext, flatActions }),
    });

    for (const flatAction of flatActions) {
      if (flatAction.type !== 'create') {
        applyFlatAction(flatAction);
      }
    }

    return { partialOptimisticCache, metadataEvents, deferredOperations };
  }

  private async executeHooksOrThrow({
    actions,
    executeForMetadata,
    executeForWorkspaceSchema,
  }: {
    actions: TUniversalAction[];
    executeForMetadata: () => Promise<void>;
    executeForWorkspaceSchema: () => Promise<void>;
  }): Promise<void> {
    const [metadataResult, workspaceSchemaResult] = await Promise.allSettled([
      this.asyncMethodPerformanceMetricWrapper({
        label: 'executeForMetadata',
        method: executeForMetadata,
      }),
      this.asyncMethodPerformanceMetricWrapper({
        label: 'executeForWorkspaceSchema',
        method: executeForWorkspaceSchema,
      }),
    ]);

    const hasMetadataError = metadataResult.status === 'rejected';
    const hasWorkspaceSchemaError = workspaceSchemaResult.status === 'rejected';

    if (!hasMetadataError && !hasWorkspaceSchemaError) {
      return;
    }

    const universalIdentifiers = actions.flatMap((action) =>
      action.type === 'create'
        ? action.flatEntities.map(
            (universalFlatEntity) => universalFlatEntity.universalIdentifier,
          )
        : [action.universalIdentifier],
    );
    const errors = {
      ...(hasMetadataError && { metadata: metadataResult.reason }),
      ...(hasWorkspaceSchemaError && {
        workspaceSchema: workspaceSchemaResult.reason,
      }),
    };

    throw new WorkspaceMigrationRunnerException({
      action: actions[0],
      errors,
      code: WorkspaceMigrationRunnerExceptionCode.EXECUTION_FAILED,
      ...(universalIdentifiers.length > 1 && {
        message: this.formatBatchFailureMessage({
          universalIdentifiers,
          errors,
        }),
      }),
    });
  }

  private formatBatchFailureMessage({
    universalIdentifiers,
    errors,
  }: {
    universalIdentifiers: string[];
    errors: WorkspaceMigrationRunnerExecutionErrors;
  }): string {
    const shownUniversalIdentifiers = universalIdentifiers.slice(
      0,
      MAX_UNIVERSAL_IDENTIFIERS_IN_BATCH_FAILURE_MESSAGE,
    );
    const omittedCount =
      universalIdentifiers.length - shownUniversalIdentifiers.length;

    return `${universalIdentifiers.length} '${this.actionType}' of '${this.metadataName}' (universalIdentifiers: ${shownUniversalIdentifiers.join(', ')}${omittedCount > 0 ? ` and ${omittedCount} more` : ''}) failed: ${formatWorkspaceMigrationRunnerExecutionErrors(errors)}`;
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
  abstract class ActionHandlerService extends BaseWorkspaceMigrationRunnerActionHandlerService<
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
