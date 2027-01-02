import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource, In, type QueryRunner } from 'typeorm';
import { type QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { DEFERRED_WORKSPACE_OPERATION_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/deferred-workspace-operation-duration-ms-bucket-boundaries.constant';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { DeferredWorkspaceOperationEntity } from 'src/engine/metadata-modules/deferred-workspace-operation/deferred-workspace-operation.entity';
import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import {
  type FlatEntityMapsCacheKeyName,
  WorkspaceManyOrAllFlatEntityMapsCacheService,
} from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { DEFERRED_WORKSPACE_OPERATION_JOB_PRIORITY } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/deferred-workspace-operation-job-priority.constant';
import { DEFERRED_WORKSPACE_OPERATION_MAX_ATTEMPTS } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/deferred-workspace-operation-max-attempts.constant';
import { DEFERRED_WORKSPACE_OPERATION_RETRY_BACKOFF } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/deferred-workspace-operation-retry-backoff.constant';
import { DEFERRED_WORKSPACE_OPERATION_STATEMENT_TIMEOUT_MS } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/deferred-workspace-operation-statement-timeout-ms.constant';
import { RUN_DEFERRED_WORKSPACE_OPERATIONS_JOB_NAME } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/run-deferred-workspace-operations-job-name.constant';
import {
  DeferredWorkspaceOperationException,
  DeferredWorkspaceOperationExceptionCode,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/deferred-workspace-operation.exception';
import { type RunDeferredWorkspaceOperationsJobData } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/jobs/run-deferred-workspace-operations.job';
import { DeferredWorkspaceOperationHandlerRegistryService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/registry/deferred-workspace-operation-handler-registry.service';
import { type DeferredWorkspaceOperationStatus } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-status.type';
import { isDeferredWorkspaceOperationNamed } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/is-deferred-workspace-operation-named.util';
import {
  type DeferredWorkspaceOperation,
  type DeferredWorkspaceOperationName,
  type DeferredWorkspaceOperationPayload,
  type PersistedDeferredWorkspaceOperation,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';
import { getMetadataNamesToLoadForWorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-metadata-names-to-load-for-workspace-migration.util';

const WAITING_STATUSES: DeferredWorkspaceOperationStatus[] = [
  'PENDING',
  'FAILED',
];

type DeferredOperationFlatEntityMaps = {
  allFlatEntityMaps: AllFlatEntityMaps;
  flatEntityMapsKeysToLoad: FlatEntityMapsCacheKeyName[];
  isRecomputed: boolean;
};

@Injectable()
export class DeferredWorkspaceOperationRunnerService {
  private readonly logger = new Logger(
    DeferredWorkspaceOperationRunnerService.name,
  );

  constructor(
    @InjectWorkspaceScopedRepository(DeferredWorkspaceOperationEntity)
    private readonly deferredWorkspaceOperationRepository: WorkspaceScopedRepository<DeferredWorkspaceOperationEntity>,
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly deferredWorkspaceOperationHandlerRegistry: DeferredWorkspaceOperationHandlerRegistryService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly metricsService: MetricsService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async persist({
    deferredOperations,
    workspaceId,
    applicationUniversalIdentifier,
    queryRunner,
  }: {
    deferredOperations: DeferredWorkspaceOperation[];
    workspaceId: string;
    applicationUniversalIdentifier: string;
    queryRunner: QueryRunner;
  }): Promise<void> {
    if (deferredOperations.length === 0) {
      return;
    }

    await queryRunner.manager
      .getRepository(DeferredWorkspaceOperationEntity)
      .save(
        deferredOperations.map(({ name, payload }, position) => ({
          workspaceId,
          applicationUniversalIdentifier,
          name,
          payload,
          position,
          runByVersion: this.twentyConfigService.get('APP_VERSION') ?? null,
        })),
      );
  }

  async persistWithoutTransaction({
    deferredOperations,
    workspaceId,
    applicationUniversalIdentifier,
  }: {
    deferredOperations: DeferredWorkspaceOperation[];
    workspaceId: string;
    applicationUniversalIdentifier: string;
  }): Promise<void> {
    const queryRunner = this.coreDataSource.createQueryRunner();

    try {
      await this.persist({
        deferredOperations,
        workspaceId,
        applicationUniversalIdentifier,
        queryRunner,
      });
    } finally {
      await queryRunner.release();
    }
  }

  async dispatchAfterCommit({
    deferredOperations,
    hasPersistedDeferredOperations,
    workspaceId,
    applicationUniversalIdentifier,
    allFlatEntityMaps,
  }: {
    deferredOperations: DeferredWorkspaceOperation[];
    hasPersistedDeferredOperations: boolean;
    workspaceId: string;
    applicationUniversalIdentifier: string;
    allFlatEntityMaps: AllFlatEntityMaps;
  }): Promise<void> {
    if (deferredOperations.length === 0) {
      return;
    }

    if (hasPersistedDeferredOperations) {
      await this.enqueue(workspaceId);

      return;
    }

    await this.executeInProcess({
      deferredOperations,
      workspaceId,
      applicationUniversalIdentifier,
      allFlatEntityMaps,
    });
  }

  async runPendingOperations(workspaceId: string): Promise<void> {
    const pendingOperations =
      await this.deferredWorkspaceOperationRepository.find(workspaceId, {
        where: { status: 'PENDING' },
        order: { createdAt: 'ASC', position: 'ASC' },
      });

    if (pendingOperations.length === 0) {
      return;
    }

    await this.workspaceCacheService.markWorkspaceLocalCacheStale(workspaceId);

    const flatEntityMapsKeysToLoad =
      this.getFlatEntityMapsKeysToLoad(pendingOperations);
    const flatEntityMaps: DeferredOperationFlatEntityMaps = {
      allFlatEntityMaps:
        await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          { workspaceId, flatMapsKeys: flatEntityMapsKeysToLoad },
        ),
      flatEntityMapsKeysToLoad,
      isRecomputed: false,
    };

    const deferredOperationDataSource =
      await this.createDeferredOperationDataSource();

    try {
      for (const pendingOperation of pendingOperations) {
        const hasSucceeded = await this.claimAndExecute({
          pendingOperation,
          flatEntityMaps,
          deferredOperationDataSource,
        });

        if (!hasSucceeded) {
          throw new DeferredWorkspaceOperationException(
            `Deferred workspace operation ${pendingOperation.id} failed for workspace ${workspaceId}, the following operations will run on retry`,
            DeferredWorkspaceOperationExceptionCode.EXECUTION_FAILED,
          );
        }
      }
    } finally {
      await deferredOperationDataSource.destroy();
    }
  }

  async findOperationPayloads<TName extends DeferredWorkspaceOperationName>({
    workspaceId,
    name,
    statuses,
  }: {
    workspaceId: string;
    name: TName;
    statuses: DeferredWorkspaceOperationStatus[];
  }): Promise<DeferredWorkspaceOperationPayload<TName>[]> {
    const deferredOperations =
      await this.deferredWorkspaceOperationRepository.find(workspaceId, {
        where: { name, status: In(statuses) },
        order: { createdAt: 'ASC', position: 'ASC' },
      });

    return deferredOperations
      .filter((deferredOperation) =>
        isDeferredWorkspaceOperationNamed(deferredOperation, name),
      )
      .map(({ payload }) => payload);
  }

  async findWaitingOperations<TName extends DeferredWorkspaceOperationName>({
    workspaceId,
    name,
  }: {
    workspaceId: string;
    name: TName;
  }): Promise<
    { id: string; payload: DeferredWorkspaceOperationPayload<TName> }[]
  > {
    const deferredOperations =
      await this.deferredWorkspaceOperationRepository.find(workspaceId, {
        where: { name, status: In(WAITING_STATUSES) },
      });

    return deferredOperations
      .filter((deferredOperation) =>
        isDeferredWorkspaceOperationNamed(deferredOperation, name),
      )
      .map(({ id, payload }) => ({ id, payload }));
  }

  async deleteWaitingOperations({
    workspaceId,
    ids,
  }: {
    workspaceId: string;
    ids: string[];
  }): Promise<void> {
    if (!isNonEmptyArray(ids)) {
      return;
    }

    await this.deferredWorkspaceOperationRepository.delete(workspaceId, {
      id: In(ids),
      status: In(WAITING_STATUSES),
    });
  }

  async findUnfinishedOperationsAcrossWorkspaces<
    TName extends DeferredWorkspaceOperationName,
  >({
    name,
  }: {
    name: TName;
  }): Promise<
    {
      workspaceId: string;
      createdAt: Date;
      payload: DeferredWorkspaceOperationPayload<TName>;
    }[]
  > {
    const unfinishedStatuses: DeferredWorkspaceOperationStatus[] = [
      'PENDING',
      'IN_PROGRESS',
    ];
    const deferredOperations = await this.coreDataSource
      .getRepository(DeferredWorkspaceOperationEntity)
      .createQueryBuilder('deferredWorkspaceOperation')
      .innerJoin(
        'deferredWorkspaceOperation.workspace',
        'workspace',
        'workspace.deletedAt IS NULL',
      )
      .where('deferredWorkspaceOperation.name = :name', { name })
      .andWhere('deferredWorkspaceOperation.status IN (:...statuses)', {
        statuses: unfinishedStatuses,
      })
      .getMany();

    return deferredOperations
      .filter((deferredOperation) =>
        isDeferredWorkspaceOperationNamed(deferredOperation, name),
      )
      .map(({ workspaceId, createdAt, payload }) => ({
        workspaceId,
        createdAt,
        payload,
      }));
  }

  async findInProgressOperationPayload<
    TName extends DeferredWorkspaceOperationName,
  >({
    workspaceId,
    name,
  }: {
    workspaceId: string;
    name: TName;
  }): Promise<DeferredWorkspaceOperationPayload<TName> | undefined> {
    const inProgressOperation =
      await this.deferredWorkspaceOperationRepository.findOne(workspaceId, {
        where: { name, status: 'IN_PROGRESS' },
        order: { startedAt: 'DESC' },
      });

    if (
      !isDefined(inProgressOperation) ||
      !isDeferredWorkspaceOperationNamed(inProgressOperation, name)
    ) {
      return undefined;
    }

    return inProgressOperation.payload;
  }

  async updateInProgressOperationPayload<
    TName extends DeferredWorkspaceOperationName,
  >({
    workspaceId,
    name,
    updatePayload,
  }: {
    workspaceId: string;
    name: TName;
    updatePayload: (
      payload: DeferredWorkspaceOperationPayload<TName>,
    ) => DeferredWorkspaceOperationPayload<TName>;
  }): Promise<void> {
    const inProgressOperation =
      await this.deferredWorkspaceOperationRepository.findOne(workspaceId, {
        where: { name, status: 'IN_PROGRESS' },
        order: { startedAt: 'DESC' },
      });

    if (
      !isDefined(inProgressOperation) ||
      !isDeferredWorkspaceOperationNamed(inProgressOperation, name)
    ) {
      return;
    }

    await this.deferredWorkspaceOperationRepository.update(
      workspaceId,
      { id: inProgressOperation.id, status: 'IN_PROGRESS' },
      {
        payload: updatePayload(inProgressOperation.payload),
        startedAt: new Date(),
      } as QueryDeepPartialEntity<DeferredWorkspaceOperationEntity>,
    );
  }

  async enqueue(workspaceId: string): Promise<void> {
    try {
      await this.messageQueueService.add<RunDeferredWorkspaceOperationsJobData>(
        RUN_DEFERRED_WORKSPACE_OPERATIONS_JOB_NAME,
        { workspaceId },
        {
          deduplication: {
            id: `deferred-workspace-operations:${workspaceId}`,
            keepLastIfActive: true,
          },
          retryLimit: DEFERRED_WORKSPACE_OPERATION_MAX_ATTEMPTS - 1,
          backoff: DEFERRED_WORKSPACE_OPERATION_RETRY_BACKOFF,
          priority: DEFERRED_WORKSPACE_OPERATION_JOB_PRIORITY,
          workspaceId,
          isWorkspaceJob: true,
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to enqueue deferred workspace operations for workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async executeInProcess({
    deferredOperations,
    workspaceId,
    applicationUniversalIdentifier,
    allFlatEntityMaps,
  }: {
    deferredOperations: DeferredWorkspaceOperation[];
    workspaceId: string;
    applicationUniversalIdentifier: string;
    allFlatEntityMaps: AllFlatEntityMaps;
  }): Promise<void> {
    const queryRunner = this.coreDataSource.createQueryRunner();

    try {
      for (const deferredOperation of deferredOperations) {
        try {
          await this.deferredWorkspaceOperationHandlerRegistry
            .getHandler(deferredOperation.name)
            .execute({
              workspaceId,
              applicationUniversalIdentifier,
              payload: deferredOperation.payload,
              allFlatEntityMaps,
              attempt: 1,
              queryRunner,
            });
        } catch (error) {
          this.logger.warn(
            `Deferred operation ${deferredOperation.name} failed for workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }
    } finally {
      await queryRunner.release();
    }
  }

  private getFlatEntityMapsKeysToLoad(
    deferredOperations: Pick<PersistedDeferredWorkspaceOperation, 'name'>[],
  ): FlatEntityMapsCacheKeyName[] {
    const metadataNames = [
      ...new Set(
        deferredOperations.flatMap(
          ({ name }) =>
            this.deferredWorkspaceOperationHandlerRegistry.getHandler(name)
              .metadataNamesToLoad,
        ),
      ),
    ];

    return getMetadataNamesToLoadForWorkspaceMigration(metadataNames).map(
      getMetadataFlatEntityMapsKey,
    );
  }

  private async executeHandler({
    pendingOperation,
    attempt,
    queryRunner,
    flatEntityMaps,
  }: {
    pendingOperation: Pick<
      DeferredWorkspaceOperationEntity,
      | 'id'
      | 'workspaceId'
      | 'name'
      | 'applicationUniversalIdentifier'
      | 'payload'
    >;
    attempt: number;
    queryRunner: QueryRunner;
    flatEntityMaps: DeferredOperationFlatEntityMaps;
  }): Promise<void> {
    const { workspaceId } = pendingOperation;
    const handler = this.deferredWorkspaceOperationHandlerRegistry.getHandler(
      pendingOperation.name,
    );
    const execute = () =>
      handler.execute({
        workspaceId,
        applicationUniversalIdentifier:
          pendingOperation.applicationUniversalIdentifier,
        payload: pendingOperation.payload,
        allFlatEntityMaps: flatEntityMaps.allFlatEntityMaps,
        attempt,
        queryRunner,
      });

    if (!flatEntityMaps.isRecomputed) {
      try {
        if ((await execute()) === 'completed') {
          return;
        }
      } catch (error) {
        if (!this.isFlatEntityNotFoundError(error)) {
          throw error;
        }
      }

      await this.flatEntityMapsCacheService.invalidateFlatEntityMaps({
        workspaceId,
        flatMapsKeys: flatEntityMaps.flatEntityMapsKeysToLoad,
      });
      flatEntityMaps.allFlatEntityMaps =
        await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId,
            flatMapsKeys: flatEntityMaps.flatEntityMapsKeysToLoad,
          },
        );
      flatEntityMaps.isRecomputed = true;
    }

    if ((await execute()) === 'retryWithFreshMetadata') {
      this.logger.log(
        `Skipping deferred operation ${pendingOperation.name} ${pendingOperation.id} for workspace ${workspaceId}: its metadata no longer exists`,
      );
    }
  }

  private isFlatEntityNotFoundError(error: unknown): boolean {
    return (
      error instanceof FlatEntityMapsException &&
      error.code === FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND
    );
  }

  private async claimAndExecute({
    pendingOperation,
    flatEntityMaps,
    deferredOperationDataSource,
  }: {
    pendingOperation: DeferredWorkspaceOperationEntity;
    flatEntityMaps: DeferredOperationFlatEntityMaps;
    deferredOperationDataSource: DataSource;
  }): Promise<boolean> {
    const { id, workspaceId } = pendingOperation;
    const attempt = pendingOperation.attempts + 1;

    const claimResult = await this.deferredWorkspaceOperationRepository.update(
      workspaceId,
      { id, status: 'PENDING' },
      { status: 'IN_PROGRESS', attempts: attempt, startedAt: new Date() },
    );

    if (claimResult.affected !== 1) {
      return true;
    }

    const queryRunner = deferredOperationDataSource.createQueryRunner();
    const executionStart = performance.now();

    try {
      await queryRunner.connect();

      await this.executeHandler({
        pendingOperation,
        attempt,
        queryRunner,
        flatEntityMaps,
      });

      await this.deferredWorkspaceOperationRepository.delete(workspaceId, {
        id,
        status: 'IN_PROGRESS',
        attempts: attempt,
      });

      this.recordExecutionDuration({
        status: 'success',
        operationName: pendingOperation.name,
        durationMs: performance.now() - executionStart,
      });
      this.metricsService.recordHistogram({
        key: MetricsKeys.DeferredWorkspaceOperationCompletionDelayMs,
        value: Date.now() - new Date(pendingOperation.createdAt).getTime(),
        unit: 'ms',
        attributes: { operation_name: pendingOperation.name },
        bucketBoundaries:
          DEFERRED_WORKSPACE_OPERATION_DURATION_MS_BUCKET_BOUNDARIES,
      });

      this.logger.log(
        `Deferred operation ${pendingOperation.name} ${id} completed for workspace ${workspaceId} in ${(performance.now() - executionStart).toFixed(0)}ms`,
      );

      return true;
    } catch (error) {
      this.recordExecutionDuration({
        status: 'fail',
        operationName: pendingOperation.name,
        durationMs: performance.now() - executionStart,
      });

      await this.deferredWorkspaceOperationRepository.update(
        workspaceId,
        { id, status: 'IN_PROGRESS', attempts: attempt },
        {
          status:
            attempt >= DEFERRED_WORKSPACE_OPERATION_MAX_ATTEMPTS
              ? 'FAILED'
              : 'PENDING',
          lastError: error instanceof Error ? error.message : String(error),
        },
      );

      this.logger.error(
        `Deferred operation ${pendingOperation.name} ${id} failed for workspace ${workspaceId} (attempt ${attempt}/${DEFERRED_WORKSPACE_OPERATION_MAX_ATTEMPTS})`,
        error instanceof Error ? error.stack : undefined,
      );

      return false;
    } finally {
      await queryRunner.release();
    }
  }

  private recordExecutionDuration({
    status,
    operationName,
    durationMs,
  }: {
    status: 'success' | 'fail';
    operationName: DeferredWorkspaceOperationName;
    durationMs: number;
  }): void {
    this.metricsService.recordHistogram({
      key: MetricsKeys.DeferredWorkspaceOperationDurationMs,
      value: durationMs,
      unit: 'ms',
      attributes: { status, operation_name: operationName },
      bucketBoundaries:
        DEFERRED_WORKSPACE_OPERATION_DURATION_MS_BUCKET_BOUNDARIES,
    });
  }

  private async createDeferredOperationDataSource(): Promise<DataSource> {
    const coreDataSourceOptions = this.coreDataSource.options;

    if (coreDataSourceOptions.type !== 'postgres') {
      throw new DeferredWorkspaceOperationException(
        `Deferred workspace operations require a postgres datasource, got ${coreDataSourceOptions.type}`,
        DeferredWorkspaceOperationExceptionCode.EXECUTION_FAILED,
      );
    }

    const deferredOperationDataSource = new DataSource({
      ...coreDataSourceOptions,
      entities: [],
      migrations: [],
      subscribers: [],
      poolSize: 1,
      extra: {
        ...coreDataSourceOptions.extra,
        query_timeout: undefined,
        statement_timeout: DEFERRED_WORKSPACE_OPERATION_STATEMENT_TIMEOUT_MS,
      },
    });

    return deferredOperationDataSource.initialize();
  }
}
