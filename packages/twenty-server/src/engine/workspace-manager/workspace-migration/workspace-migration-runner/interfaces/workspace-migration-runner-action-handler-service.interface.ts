import { Inject, SetMetadata } from '@nestjs/common';

import { AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { QueryRunner } from 'typeorm';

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
import { expandFoldedCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/expand-folded-create-actions.util';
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
  type WorkspaceMigrationCreateActionRunnerContext,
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

const MAX_UNIVERSAL_IDENTIFIERS_IN_FOLDED_CREATE_ERROR = 10;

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

  public abstract transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
  ): Promise<TFlatAction>;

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

  executeForMetadata(
    _context: WorkspaceMigrationActionRunnerContext<TFlatAction>,
  ): Promise<void> {
    return Promise.resolve();
  }

  executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<TFlatAction>,
  ): Promise<void> {
    return Promise.resolve();
  }

  executeCreateForMetadata(
    context: WorkspaceMigrationCreateActionRunnerContext<TFlatAction>,
  ): Promise<void> {
    return this.insertFlatEntitiesInRepository({
      queryRunner: context.queryRunner,
      flatEntities: context.flatActions.map(
        (flatAction) =>
          (
            flatAction as AllFlatWorkspaceMigrationAction<
              'create',
              TMetadataName
            >
          ).flatEntity as MetadataFlatEntity<TMetadataName>,
      ),
    });
  }

  executeCreateForWorkspaceSchema(
    _context: WorkspaceMigrationCreateActionRunnerContext<TFlatAction>,
  ): Promise<void> {
    return Promise.resolve();
  }

  protected getDeferredOperation(
    _context: WorkspaceMigrationActionRunnerContext<TFlatAction>,
  ): DeferredWorkspaceOperation | undefined {
    return undefined;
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
    context: WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
  ): Promise<ActionHandlerExecuteResult<TMetadataName>> {
    if (context.action.type === 'create') {
      return this.executeCreate(context);
    }

    const flatAction =
      await this.transpileUniversalActionToFlatActionOrThrow(context);

    await this.executeHooksOrThrow({
      universalActions: [context.action],
      executeForMetadata: () =>
        this.executeForMetadata({ ...context, flatAction }),
      executeForWorkspaceSchema: () =>
        this.executeForWorkspaceSchema({ ...context, flatAction }),
    });

    const metadataEvents = this.deriveMetadataEventsFromFlatAction({
      flatAction,
      allFlatEntityMaps: context.allFlatEntityMaps,
    });

    const deferredOperation = this.getDeferredOperation({
      ...context,
      flatAction,
    });

    const deferredOperations: DeferredWorkspaceOperation[] = isDefined(
      deferredOperation,
    )
      ? [deferredOperation]
      : [];

    const partialOptimisticCache =
      this.optimisticallyApplyActionOnAllFlatEntityMaps({
        flatAction,
        allFlatEntityMaps: context.allFlatEntityMaps,
      });

    return { partialOptimisticCache, metadataEvents, deferredOperations };
  }

  private async executeCreate(
    context: WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
  ): Promise<ActionHandlerExecuteResult<TMetadataName>> {
    const universalCreateActions = expandFoldedCreateActions([context.action]);
    const flatActions: TFlatAction[] = [];
    const metadataEvents: MetadataEvent[] = [];
    const deferredOperations: DeferredWorkspaceOperation[] = [];
    let partialOptimisticCache =
      {} as ActionHandlerExecuteResult<TMetadataName>['partialOptimisticCache'];

    for (const universalCreateAction of universalCreateActions) {
      const flatAction = await this.transpileUniversalActionToFlatActionOrThrow(
        { ...context, action: universalCreateAction },
      );

      flatActions.push(flatAction);

      metadataEvents.push(
        ...this.deriveMetadataEventsFromFlatAction({
          flatAction,
          allFlatEntityMaps: context.allFlatEntityMaps,
        }),
      );

      const deferredOperation = this.getDeferredOperation({
        ...context,
        action: universalCreateAction,
        flatAction,
      });

      if (isDefined(deferredOperation)) {
        deferredOperations.push(deferredOperation);
      }

      partialOptimisticCache = {
        ...partialOptimisticCache,
        ...this.optimisticallyApplyActionOnAllFlatEntityMaps({
          flatAction,
          allFlatEntityMaps: context.allFlatEntityMaps,
        }),
      };
    }

    await this.executeHooksOrThrow({
      universalActions: universalCreateActions,
      executeForMetadata: () =>
        this.executeCreateForMetadata({ ...context, flatActions }),
      executeForWorkspaceSchema: () =>
        this.executeCreateForWorkspaceSchema({ ...context, flatActions }),
    });

    return { partialOptimisticCache, metadataEvents, deferredOperations };
  }

  private async executeHooksOrThrow({
    universalActions,
    executeForMetadata,
    executeForWorkspaceSchema,
  }: {
    universalActions: TUniversalAction[];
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

    const errors = {
      ...(hasMetadataError && { metadata: metadataResult.reason }),
      ...(hasWorkspaceSchemaError && {
        workspaceSchema: workspaceSchemaResult.reason,
      }),
    };

    throw new WorkspaceMigrationRunnerException({
      action: universalActions[0],
      errors,
      code: WorkspaceMigrationRunnerExceptionCode.EXECUTION_FAILED,
      ...(universalActions.length > 1 && {
        message: this.formatFoldedCreateFailureMessage({
          universalActions,
          errors,
        }),
      }),
    });
  }

  private formatFoldedCreateFailureMessage({
    universalActions,
    errors,
  }: {
    universalActions: TUniversalAction[];
    errors: WorkspaceMigrationRunnerExecutionErrors;
  }): string {
    const universalIdentifiers = universalActions
      .slice(0, MAX_UNIVERSAL_IDENTIFIERS_IN_FOLDED_CREATE_ERROR)
      .map((createAction) =>
        createAction.type === 'create'
          ? createAction.flatEntity.universalIdentifier
          : createAction.universalIdentifier,
      );
    const omittedCount = universalActions.length - universalIdentifiers.length;

    return `Create of ${universalActions.length} '${this.metadataName}' (universalIdentifiers: ${universalIdentifiers.join(', ')}${omittedCount > 0 ? ` and ${omittedCount} more` : ''}) failed: ${formatWorkspaceMigrationRunnerExecutionErrors(errors)}`;
  }

  async rollback(
    context: Omit<
      WorkspaceMigrationActionRunnerArgs<TUniversalAction>,
      'queryRunner'
    >,
  ): Promise<void> {
    try {
      for (const universalAction of expandFoldedCreateActions([
        context.action,
      ])) {
        await this.rollbackForMetadata({ ...context, action: universalAction });
      }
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
