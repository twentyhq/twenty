import isEqual from 'lodash.isequal';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { type AllMetadataName } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { LoggerService } from 'src/engine/core-modules/logger/logger.service';
import { WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/workspace-migration-duration-ms-bucket-boundaries.constant';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getFlatEntityMapsExceptionContext } from 'src/engine/metadata-modules/flat-entity/utils/get-flat-entity-maps-exception-context.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { withDerivedFieldMetadataMaps } from 'src/engine/metadata-modules/flat-entity/utils/with-derived-field-metadata-maps.util';
import { createSearchFieldMetadatasByTsVectorFieldIdAccessor } from 'src/engine/metadata-modules/flat-search-field-metadata/utils/create-search-field-metadatas-by-ts-vector-field-id-accessor.util';
import { WorkspaceMetadataVersionService } from 'src/engine/metadata-modules/workspace-metadata-version/services/workspace-metadata-version.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceCacheKeyName } from 'src/engine/workspace-cache/types/workspace-cache-key.type';
import { WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';
import {
  WorkspaceMigrationRunnerException,
  WorkspaceMigrationRunnerExceptionCode,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-runner.exception';
import { type ActionHandlerExecuteResult } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';
import { InFlightDeferredWorkspaceOperationsService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/in-flight-deferred-workspace-operations.service';
import { SCHEMA_AFFECTING_WORKSPACE_MIGRATION_METADATA_NAMES } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/schema-affecting-workspace-migration-metadata-names.constant';
import { isSchemaAffectingWorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/is-schema-affecting-workspace-migration.util';
import { WorkspaceMigrationRunnerActionHandlerRegistryService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/registry/workspace-migration-runner-action-handler-registry.service';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';
import { type DeferredWorkspaceOperation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';
import { getDerivedCacheTriggers } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-derived-cache-triggers.util';
import { getFlatEntityMapsKeysToInvalidateForWorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-flat-entity-maps-keys-to-invalidate-for-workspace-migration.util';
import { computeFieldMetadataOptionEnumChanges } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/compute-field-metadata-option-enum-changes.util';
import { FieldMetadataOptionEnumSchemaService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/field-metadata-option-enum-schema.service';
import { getMetadataNamesToLoadForWorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-metadata-names-to-load-for-workspace-migration.util';
import { type WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { flattenCreateManyActions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/flatten-create-many-actions.util';
import { type RunnableWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-create-many-workspace-migration-action.type';
import { buildPreallocatedIdByUniversalIdentifierFromActions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/build-preallocated-id-by-universal-identifier-from-actions.util';

@Injectable()
export class WorkspaceMigrationRunnerService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly workspaceMigrationRunnerActionHandlerRegistry: WorkspaceMigrationRunnerActionHandlerRegistryService,
    private readonly workspaceMetadataVersionService: WorkspaceMetadataVersionService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly metricsService: MetricsService,
    private readonly logger: LoggerService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService,
    private readonly inFlightDeferredWorkspaceOperationsService: InFlightDeferredWorkspaceOperationsService,
    private readonly fieldMetadataOptionEnumSchemaService: FieldMetadataOptionEnumSchemaService,
  ) {}

  async invalidateCache({
    allFlatEntityMapsKeys,
    workspaceId,
    hasSchemaMetadataChanged = SCHEMA_AFFECTING_WORKSPACE_MIGRATION_METADATA_NAMES.some(
      (metadataName) =>
        allFlatEntityMapsKeys.includes(
          getMetadataFlatEntityMapsKey(metadataName),
        ),
    ),
    hasMorphRelationFieldChanged = false,
    hasRolesPermissionsChanged = getDerivedCacheTriggers(allFlatEntityMapsKeys)
      .hasRolesPermissionsChanged,
    hasWorkflowVersionsChanged = getDerivedCacheTriggers(allFlatEntityMapsKeys)
      .hasWorkflowVersionsChanged,
    hasApplicationVariablesChanged = getDerivedCacheTriggers(
      allFlatEntityMapsKeys,
    ).hasApplicationVariablesChanged,
  }: {
    allFlatEntityMapsKeys: (keyof AllFlatEntityMaps)[];
    workspaceId: string;
    hasSchemaMetadataChanged?: boolean;
    hasMorphRelationFieldChanged?: boolean;
    hasRolesPermissionsChanged?: boolean;
    hasWorkflowVersionsChanged?: boolean;
    hasApplicationVariablesChanged?: boolean;
  }): Promise<void> {
    this.logger.perfTime(
      'Runner',
      `Cache invalidation ${allFlatEntityMapsKeys.join()}`,
    );

    const cacheKeyNamesToInvalidate: WorkspaceCacheKeyName[] = [
      ...new Set([
        ...withDerivedFieldMetadataMaps(allFlatEntityMapsKeys),
        ...(hasRolesPermissionsChanged || hasMorphRelationFieldChanged
          ? [
              'rolesPermissions' as const,
              'rlsWorkspaceMemberRelationValueMaps' as const,
            ]
          : []),
        ...(hasWorkflowVersionsChanged
          ? ['workflowAutomatedTriggerMaps' as const]
          : []),
        ...(hasApplicationVariablesChanged
          ? ['userApplicationVariableValueMaps' as const]
          : []),
      ]),
    ];

    await this.workspaceCacheService.invalidateAndRecompute(
      workspaceId,
      cacheKeyNamesToInvalidate,
    );

    if (hasSchemaMetadataChanged) {
      await this.workspaceMetadataVersionService.incrementMetadataVersion(
        workspaceId,
      );
      await this.workspaceCacheService.flush(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);
    }

    this.logger.perfTimeEnd(
      'Runner',
      `Cache invalidation ${allFlatEntityMapsKeys.join()}`,
    );
  }

  private recordRunPhaseMetric({
    phase,
    status,
    value,
  }: {
    phase:
      | 'initial-cache-retrieval'
      | 'flat-maps-clone'
      | 'action-execution'
      | 'commit'
      | 'cache-invalidation';
    status: 'success' | 'fail';
    value: number;
  }): void {
    this.metricsService.recordHistogram({
      key: MetricsKeys.WorkspaceMigrationRunPhaseDurationMs,
      value,
      unit: 'ms',
      attributes: { phase, status },
      bucketBoundaries: WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES,
    });
  }

  private async logBlockingDbActivity(): Promise<void> {
    try {
      // Metadata only (no query text) to avoid logging literals from other sessions.
      const rows = await this.coreDataSource.query(
        `SELECT pid, state, wait_event_type, wait_event,
                now() - query_start AS running_for, pg_blocking_pids(pid) AS blocked_by
         FROM pg_stat_activity
         WHERE datname = current_database()
           AND state <> 'idle'
           AND pid <> pg_backend_pid()
         ORDER BY query_start ASC`,
      );

      this.logger.error(
        `[install-perf] active DB sessions at failure: ${JSON.stringify(rows)}`,
        'Runner',
      );
    } catch (snapshotError) {
      this.logger.error(
        `[install-perf] could not snapshot pg_stat_activity: ${
          snapshotError instanceof Error
            ? snapshotError.message
            : String(snapshotError)
        }`,
        'Runner',
      );
    }
  }

  run = async (args: {
    workspaceMigration: WorkspaceMigration<RunnableWorkspaceMigrationAction>;
    workspaceId: string;
    shouldDeferActions?: boolean;
  }): Promise<{
    allFlatEntityMaps: AllFlatEntityMaps;
    metadataEvents: MetadataEvent[];
    hasSchemaMetadataChanged: boolean;
  }> => {
    const runStart = performance.now();

    const shouldDeferActions = args.shouldDeferActions ?? true;

    // Inline callers (upgrades, seeding) may run before the deferred operations table exists.
    if (shouldDeferActions) {
      await this.throwIfSchemaAffectingDeferredOperationsAreInProgress(args);
    }

    try {
      const result = await this.executeRun({ ...args, shouldDeferActions });

      this.metricsService.recordHistogram({
        key: MetricsKeys.WorkspaceMigrationRunDurationMs,
        value: performance.now() - runStart,
        unit: 'ms',
        attributes: { status: 'success' },
        bucketBoundaries: WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES,
      });

      return result;
    } catch (error) {
      this.metricsService.recordHistogram({
        key: MetricsKeys.WorkspaceMigrationRunDurationMs,
        value: performance.now() - runStart,
        unit: 'ms',
        attributes: { status: 'fail' },
        bucketBoundaries: WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES,
      });

      throw error;
    }
  };

  private throwIfSchemaAffectingDeferredOperationsAreInProgress = async ({
    workspaceMigration: { actions },
    workspaceId,
  }: {
    workspaceMigration: WorkspaceMigration<RunnableWorkspaceMigrationAction>;
    workspaceId: string;
  }): Promise<void> => {
    if (
      !isSchemaAffectingWorkspaceMigration(flattenCreateManyActions(actions))
    ) {
      return;
    }

    await this.inFlightDeferredWorkspaceOperationsService.throwIfSchemaAffectingOperationsAreInProgress(
      workspaceId,
    );
  };

  private executeRunnableAction = async ({
    runnableAction,
    context,
  }: {
    runnableAction: RunnableWorkspaceMigrationAction;
    context: Omit<
      WorkspaceMigrationActionRunnerArgs<AllUniversalWorkspaceMigrationAction>,
      'action'
    >;
  }): Promise<ActionHandlerExecuteResult<AllMetadataName>[]> => {
    if (runnableAction.type === 'createMany') {
      return await this.workspaceMigrationRunnerActionHandlerRegistry.executeActionHandlersInBatchOrThrow(
        { actions: runnableAction.actions, context },
      );
    }

    return [
      await this.workspaceMigrationRunnerActionHandlerRegistry.executeActionHandler(
        {
          action: runnableAction,
          context: { ...context, action: runnableAction },
        },
      ),
    ];
  };

  private executeRun = async ({
    workspaceMigration: {
      actions: runnableActions,
      applicationUniversalIdentifier,
    },
    workspaceId,
    shouldDeferActions = true,
  }: {
    workspaceMigration: WorkspaceMigration<RunnableWorkspaceMigrationAction>;
    workspaceId: string;
    shouldDeferActions?: boolean;
  }): Promise<{
    allFlatEntityMaps: AllFlatEntityMaps;
    metadataEvents: MetadataEvent[];
    hasSchemaMetadataChanged: boolean;
  }> => {
    const actions = flattenCreateManyActions(runnableActions);

    if (this.twentyConfigService.get('WORKSPACE_SCHEMA_DDL_LOCKED')) {
      throw new WorkspaceMigrationRunnerException({
        message:
          'Workspace schema DDL changes are locked. This is typically set during hot upgrades.',
        code: WorkspaceMigrationRunnerExceptionCode.DDL_LOCKED,
      });
    }

    this.logger.perfTime('Runner', 'Total execution');
    this.logger.perfTime('Runner', 'Initial cache retrieval');

    const initialCacheRetrievalStart = performance.now();

    const queryRunner = this.coreDataSource.createQueryRunner();

    const actionMetadataNames = [
      ...new Set(actions.flatMap((action) => action.metadataName)),
    ];
    const hasSchemaMetadataChanged =
      isSchemaAffectingWorkspaceMigration(actions);

    const hasSearchVectorRebuildAction = actions.some(
      (action) =>
        action.metadataName === 'fieldMetadata' &&
        action.type === 'update' &&
        action.rebuildSearchVector === true,
    );

    const searchVectorRebuildMetadataNames: AllMetadataName[] =
      hasSearchVectorRebuildAction ? ['index'] : [];

    // An option action alters the enum of its field's column, which needs the field's object.
    const fieldMetadataOptionEnumMetadataNames: AllMetadataName[] =
      actionMetadataNames.includes('fieldMetadataOption')
        ? ['fieldMetadata', 'objectMetadata']
        : [];

    const actionsMetadataAndRelatedMetadataNames: AllMetadataName[] = [
      ...new Set([
        ...getMetadataNamesToLoadForWorkspaceMigration(actionMetadataNames),
        ...searchVectorRebuildMetadataNames,
        ...fieldMetadataOptionEnumMetadataNames,
      ]),
    ];
    const allFlatEntityMapsKeys = actionsMetadataAndRelatedMetadataNames.map(
      getMetadataFlatEntityMapsKey,
    );

    const flatEntityMapsKeysToInvalidate =
      getFlatEntityMapsKeysToInvalidateForWorkspaceMigration(actions);

    const {
      hasRolesPermissionsChanged,
      hasWorkflowVersionsChanged,
      hasApplicationVariablesChanged,
    } = getDerivedCacheTriggers(allFlatEntityMapsKeys);

    const cachedAllFlatEntityMaps =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps<
        typeof allFlatEntityMapsKeys
      >({
        workspaceId,
        flatMapsKeys: allFlatEntityMapsKeys,
      });

    this.logger.perfTimeEnd('Runner', 'Initial cache retrieval');

    const hasMorphRelationFieldChanged = actions.some(
      (action) =>
        action.metadataName === 'fieldMetadata' &&
        (action.type === 'create'
          ? action.flatEntity
          : cachedAllFlatEntityMaps.flatFieldMetadataMaps
              ?.byUniversalIdentifier[action.universalIdentifier]
        )?.type === FieldMetadataType.MORPH_RELATION,
    );

    const initialCacheRetrievalMs =
      performance.now() - initialCacheRetrievalStart;

    this.recordRunPhaseMetric({
      phase: 'initial-cache-retrieval',
      status: 'success',
      value: initialCacheRetrievalMs,
    });

    this.logger.perf(
      `[install-perf] Runner initial cache retrieval (getOrRecomputeManyOrAllFlatEntityMaps) took ${initialCacheRetrievalMs.toFixed(1)}ms for ${allFlatEntityMapsKeys.length} flat-maps keys`,
      'Runner',
    );

    const cloneStart = performance.now();

    let allFlatEntityMaps = structuredClone(cachedAllFlatEntityMaps);

    const cloneMs = performance.now() - cloneStart;

    this.recordRunPhaseMetric({
      phase: 'flat-maps-clone',
      status: 'success',
      value: cloneMs,
    });

    this.logger.perf(
      `[install-perf] Runner flat-maps clone took ${cloneMs.toFixed(1)}ms for ${allFlatEntityMapsKeys.length} flat-maps keys`,
      'Runner',
    );

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const applicationId =
      flatApplicationMaps.idByUniversalIdentifier[
        applicationUniversalIdentifier
      ];
    const flatApplication = isDefined(applicationId)
      ? flatApplicationMaps.byId[applicationId]
      : undefined;

    if (!isDefined(applicationId) || !isDefined(flatApplication)) {
      throw new WorkspaceMigrationRunnerException({
        message: `Could not find application for application with universal identifier: ${applicationUniversalIdentifier}`,
        code: WorkspaceMigrationRunnerExceptionCode.APPLICATION_NOT_FOUND,
      });
    }

    const preallocatedIdByUniversalIdentifierByMetadataName =
      buildPreallocatedIdByUniversalIdentifierFromActions(actions);

    this.logger.perfTime('Runner', 'Transaction execution');

    await queryRunner.connect();
    await queryRunner.startTransaction();

    const allMetadataEvents: MetadataEvent[] = [];
    const allDeferredOperations: DeferredWorkspaceOperation[] = [];

    const transactionStart = performance.now();
    let slowestActionMs = 0;
    let slowestActionLabel = 'n/a';
    let actionCount = 0;

    const fieldMetadataOptionEnumChanges =
      computeFieldMetadataOptionEnumChanges({
        actions,
        flatFieldMetadataOptionMaps:
          cachedAllFlatEntityMaps.flatFieldMetadataOptionMaps,
      });

    const searchFieldMetadatasByTsVectorFieldIdAccessor =
      createSearchFieldMetadatasByTsVectorFieldIdAccessor(
        () => allFlatEntityMaps.flatSearchFieldMetadataMaps,
      );

    try {
      await queryRunner.query(`SET LOCAL lock_timeout = '8s'`);

      await this.fieldMetadataOptionEnumSchemaService.applyEnumChangesOfFieldsWithoutFieldAction(
        {
          fieldMetadataOptionEnumChanges,
          allFlatEntityMaps,
          queryRunner,
          workspaceId,
        },
      );

      for (const runnableAction of runnableActions) {
        const batchStart = performance.now();
        const context = {
          flatApplication,
          allFlatEntityMaps,
          queryRunner,
          workspaceId,
          preallocatedIdByUniversalIdentifierByMetadataName,
          getSearchFieldMetadatasByTsVectorFieldId:
            searchFieldMetadatasByTsVectorFieldIdAccessor.get,
          fieldMetadataOptionEnumChanges,
          shouldDeferActions,
        };

        const results = await this.executeRunnableAction({
          runnableAction,
          context,
        });

        const batchMs = performance.now() - batchStart;
        const batchLabel =
          runnableAction.type === 'createMany'
            ? `createMany:${runnableAction.metadataName} x${runnableAction.actions.length}`
            : `${runnableAction.type}:${runnableAction.metadataName}`;

        actionCount += results.length;

        if (batchMs > slowestActionMs) {
          slowestActionMs = batchMs;
          slowestActionLabel = batchLabel;
        }

        if (batchMs > 50) {
          this.logger.perf(
            `[install-perf] slow action ${batchLabel} took ${batchMs.toFixed(1)}ms`,
            'Runner',
          );
        }

        for (const {
          partialOptimisticCache,
          metadataEvents,
          deferredOperations,
        } of results) {
          allFlatEntityMaps = {
            ...allFlatEntityMaps,
            ...partialOptimisticCache,
          } as typeof allFlatEntityMaps;

          allMetadataEvents.push(...metadataEvents);
          // Several actions can ask for the same operation, such as two formulas of one object: it runs once
          allDeferredOperations.push(
            ...deferredOperations.filter(
              (deferredOperation) =>
                !allDeferredOperations.some((collectedDeferredOperation) =>
                  isEqual(collectedDeferredOperation, deferredOperation),
                ),
            ),
          );
        }

        if (runnableAction.metadataName === 'searchFieldMetadata') {
          searchFieldMetadatasByTsVectorFieldIdAccessor.invalidate();
        }
      }

      if (shouldDeferActions) {
        await this.deferredWorkspaceOperationRunnerService.persist({
          deferredOperations: allDeferredOperations,
          workspaceId,
          applicationUniversalIdentifier,
          queryRunner,
        });
      }

      const commitStart = performance.now();

      await queryRunner.commitTransaction();

      const commitMs = performance.now() - commitStart;
      const transactionMs = performance.now() - transactionStart;

      this.recordRunPhaseMetric({
        phase: 'action-execution',
        status: 'success',
        value: transactionMs - commitMs,
      });

      this.recordRunPhaseMetric({
        phase: 'commit',
        status: 'success',
        value: commitMs,
      });

      this.logger.perf(
        `[install-perf] Runner transaction summary: ${actionCount} actions, total transaction ${transactionMs.toFixed(1)}ms (commit ${commitMs.toFixed(1)}ms), slowest action ${slowestActionLabel} ${slowestActionMs.toFixed(1)}ms`,
        'Runner',
      );

      this.logger.perfTimeEnd('Runner', 'Transaction execution');
    } catch (error) {
      this.recordRunPhaseMetric({
        phase: 'action-execution',
        status: 'fail',
        value: performance.now() - transactionStart,
      });

      this.logger.error(
        `[install-perf] migration failed after ${actionCount} action(s): ${
          error instanceof Error ? error.message : String(error)
        }`,
        'Runner',
      );

      if (queryRunner.isTransactionActive && !queryRunner.isReleased) {
        await queryRunner
          .rollbackTransaction()
          .catch((rollbackError) =>
            this.logger.error(
              `[install-perf] rollback failed: ${rollbackError.message}`,
              'Runner',
            ),
          );
      } else {
        this.logger.error(
          `[install-perf] skipping rollback (txnActive=${queryRunner.isTransactionActive} released=${queryRunner.isReleased})`,
          'Runner',
        );
      }

      await queryRunner.release();

      await this.logBlockingDbActivity();

      const invertedActions = [...actions].reverse();

      for (const invertedAction of invertedActions) {
        await this.workspaceMigrationRunnerActionHandlerRegistry.executeActionRollbackHandler(
          {
            action: invertedAction,
            context: {
              flatApplication,
              action: invertedAction,
              allFlatEntityMaps,
              workspaceId,
            },
          },
        );
      }

      try {
        await this.invalidateCache({
          allFlatEntityMapsKeys: flatEntityMapsKeysToInvalidate,
          workspaceId,
          hasSchemaMetadataChanged,
          hasMorphRelationFieldChanged,
          hasRolesPermissionsChanged,
          hasWorkflowVersionsChanged,
          hasApplicationVariablesChanged,
        });
      } catch (cacheError) {
        this.logger.error(
          `Cache invalidation failed after rollback: ${cacheError}`,
          'Runner',
        );
      }

      if (error instanceof WorkspaceMigrationRunnerException) {
        throw error;
      }

      throw new WorkspaceMigrationRunnerException({
        message: error.message,
        code: WorkspaceMigrationRunnerExceptionCode.INTERNAL_SERVER_ERROR,
        context: getFlatEntityMapsExceptionContext(error),
      });
    } finally {
      if (!queryRunner.isReleased) {
        await queryRunner.release();
      }
    }

    const postCommitInvalidateStart = performance.now();

    try {
      await this.invalidateCache({
        allFlatEntityMapsKeys: flatEntityMapsKeysToInvalidate,
        workspaceId,
        hasSchemaMetadataChanged,
        hasMorphRelationFieldChanged,
        hasRolesPermissionsChanged,
        hasWorkflowVersionsChanged,
        hasApplicationVariablesChanged,
      });

      this.recordRunPhaseMetric({
        phase: 'cache-invalidation',
        status: 'success',
        value: performance.now() - postCommitInvalidateStart,
      });
    } catch (cacheError) {
      this.recordRunPhaseMetric({
        phase: 'cache-invalidation',
        status: 'fail',
        value: performance.now() - postCommitInvalidateStart,
      });

      this.logger.error(
        `Cache invalidation failed after committed transaction: ${cacheError}`,
        'Runner',
      );
    }

    const postCommitInvalidateMs =
      performance.now() - postCommitInvalidateStart;

    this.logger.perf(
      `[install-perf] Runner post-commit invalidateCache took ${postCommitInvalidateMs.toFixed(1)}ms for ${flatEntityMapsKeysToInvalidate.length} flat-maps keys`,
      'Runner',
    );

    await this.deferredWorkspaceOperationRunnerService.dispatchAfterCommit({
      deferredOperations: allDeferredOperations,
      hasPersistedDeferredOperations: shouldDeferActions,
      workspaceId,
      applicationUniversalIdentifier,
      allFlatEntityMaps,
    });

    this.logger.perfTimeEnd('Runner', 'Total execution');

    return {
      allFlatEntityMaps,
      metadataEvents: allMetadataEvents,
      hasSchemaMetadataChanged,
    };
  };
}
