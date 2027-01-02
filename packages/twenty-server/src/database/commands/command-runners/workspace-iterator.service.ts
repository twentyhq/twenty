import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import chalk from 'chalk';
import { isNonEmptyString } from '@sniptt/guards';
import {
  PROVISIONED_WORKSPACE_ACTIVATION_STATUSES,
  WorkspaceActivationStatus,
} from 'twenty-shared/workspace';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource, MoreThanOrEqual, Raw, Repository } from 'typeorm';

import { CommandShutdownService } from 'src/database/commands/command-runners/command-shutdown.service';
import { activationStatusIn } from 'src/database/commands/command-runners/utils/activation-status-in.util';
import { withWorkerLogColor } from 'src/database/commands/command-runners/utils/color-upgrade-logs.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationRunnerException } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-runner.exception';
import { createConcurrencyLimiter } from 'src/utils/create-concurrency-limiter.util';

export type WorkspaceIteratorShard = {
  index: number;
  total: number;
};

export type WorkspaceIteratorArgs = {
  workspaceIds?: string[];
  exceptWorkspaceIds?: Set<string>;
  activationStatuses?: WorkspaceActivationStatus[];
  startFromWorkspaceId?: string;
  workspaceCountLimit?: number;
  shard?: WorkspaceIteratorShard;
  dryRun?: boolean;
  maxWorkers?: number;
  waitUntilWorkspaceCanStart?: (
    workspace: Pick<
      WorkspaceIteratorContext,
      'workspaceId' | 'index' | 'total'
    >,
  ) => Promise<void>;
  callback: (context: WorkspaceIteratorContext) => Promise<void>;
};

export type WorkspaceIteratorContext = {
  workspaceId: string;
  databaseSchema?: string;
  dataSource?: DataSource;
  index: number;
  total: number;
  workerId: number;
};

export type WorkspaceIteratorReport = {
  fail: {
    workspaceId: string;
    error: Error;
  }[];
  success: {
    workspaceId: string;
  }[];
  skipped: {
    workspaceId: string;
  }[];
  interrupted: boolean;
};

const DEFAULT_ACTIVATION_STATUSES = PROVISIONED_WORKSPACE_ACTIVATION_STATUSES;

@Injectable()
export class WorkspaceIteratorService {
  private readonly logger = new Logger(WorkspaceIteratorService.name);

  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly commandShutdownService: CommandShutdownService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  listenToShutdownSignals(): void {
    this.commandShutdownService.listenToShutdownSignals();
  }

  async iterate(args: WorkspaceIteratorArgs): Promise<WorkspaceIteratorReport> {
    const { callback, ...options } = args;

    const report: WorkspaceIteratorReport = {
      fail: [],
      success: [],
      skipped: [],
      interrupted: false,
    };

    const candidateWorkspaceIds = isDefined(options.workspaceIds)
      ? options.workspaceIds
      : await this.fetchWorkspaceIds(options);
    const isExcepted = (workspaceId: string) =>
      options.exceptWorkspaceIds?.has(workspaceId.toLowerCase()) ?? false;
    const exceptedWorkspaceIds = candidateWorkspaceIds.filter(isExcepted);
    const workspaceIdsToProcess = candidateWorkspaceIds.filter(
      (workspaceId) => !isExcepted(workspaceId),
    );

    if (isNonEmptyArray(exceptedWorkspaceIds)) {
      this.logger.log(
        `Leaving out ${exceptedWorkspaceIds.length} workspace(s) listed as exceptions`,
      );
      report.skipped.push(
        ...exceptedWorkspaceIds.map((workspaceId) => ({ workspaceId })),
      );
    }

    if (options.dryRun) {
      this.logger.log(chalk.yellow('Dry run mode: No changes will be applied'));
    }

    const maxWorkers = options.maxWorkers ?? 1;
    const total = workspaceIdsToProcess.length;
    const runWithConcurrencyLimit = createConcurrencyLimiter(maxWorkers);
    const idleWorkerIds = Array.from(
      { length: maxWorkers },
      (_, workerIndex) => workerIndex + 1,
    );
    const untouchedWorkspaceIds: string[] = [];
    let hasUnexpectedError = false;
    const shouldStop = () =>
      hasUnexpectedError || this.commandShutdownService.isShutdownRequested();

    const settledTasks = await Promise.allSettled(
      workspaceIdsToProcess.map((workspaceId, index) =>
        runWithConcurrencyLimit(async () => {
          if (!shouldStop()) {
            try {
              await options.waitUntilWorkspaceCanStart?.({
                workspaceId,
                index,
                total,
              });
            } catch (error) {
              hasUnexpectedError = true;
              throw error;
            }
          }

          if (shouldStop()) {
            untouchedWorkspaceIds.push(workspaceId);

            return;
          }

          const workerId = idleWorkerIds.shift();

          if (!isDefined(workerId)) {
            throw new Error('More tasks are running than maxWorkers allows');
          }

          try {
            await withWorkerLogColor(workerId, () =>
              this.processWorkspace({
                report,
                workspaceId,
                index,
                total,
                workerId,
                callback,
              }),
            );
          } catch (error) {
            hasUnexpectedError = true;
            throw error;
          } finally {
            idleWorkerIds.push(workerId);
          }
        }),
      ),
    );

    const unexpectedErrors = [
      ...new Set(
        settledTasks.flatMap((settledTask) =>
          settledTask.status === 'rejected' ? [settledTask.reason] : [],
        ),
      ),
    ];

    if (unexpectedErrors.length === 0 && untouchedWorkspaceIds.length > 0) {
      this.logger.warn(
        `Shutdown requested, stopping before workspace ${untouchedWorkspaceIds[0]}. ` +
          `${untouchedWorkspaceIds.length} workspace(s) left untouched.`,
      );

      report.interrupted = true;
    }

    report.fail.forEach(({ error, workspaceId }) => {
      this.logger.error(
        `Error in workspace ${workspaceId}: ${error.message}`,
        error.stack,
      );

      if (error instanceof WorkspaceMigrationBuilderException) {
        this.logger.error(
          `Migration validation report for workspace ${workspaceId}: ${JSON.stringify(error.failedWorkspaceMigrationBuildResult.report, null, 2)}`,
        );
      }

      if (error instanceof WorkspaceMigrationRunnerException && error.errors) {
        for (const [label, innerError] of Object.entries(error.errors)) {
          if (!isDefined(innerError)) {
            continue;
          }

          if (innerError instanceof Error) {
            this.logger.error(
              `Caused by ${label} in workspace ${workspaceId}: ${innerError.message}`,
              innerError.stack,
            );
          } else {
            this.logger.error(
              `Caused by ${label} in workspace ${workspaceId}: ${String(innerError)}`,
            );
          }
        }
      }
    });

    if (unexpectedErrors.length > 0) {
      for (const unexpectedError of unexpectedErrors.slice(1)) {
        this.logger.error(
          `Unexpected error while iterating workspaces: ${String(unexpectedError)}`,
          unexpectedError instanceof Error ? unexpectedError.stack : undefined,
        );
      }

      throw unexpectedErrors[0];
    }

    return report;
  }

  private async processWorkspace({
    report,
    workspaceId,
    index,
    total,
    workerId,
    callback,
  }: {
    report: WorkspaceIteratorReport;
    workspaceId: string;
    index: number;
    total: number;
    workerId: number;
    callback: WorkspaceIteratorArgs['callback'];
  }): Promise<void> {
    this.logger.log(
      `Running on workspace ${workspaceId} ${index + 1}/${total}`,
    );

    try {
      const workspace = await this.workspaceRepository.findOne({
        // TypeORM discards a row when every explicitly selected value is null.
        select: ['id', 'databaseSchema'],
        where: { id: workspaceId },
      });

      if (!isDefined(workspace)) {
        this.recordDeletedWorkspace({ report, workspaceId });

        return;
      }

      const authContext = buildSystemAuthContext(workspaceId);

      await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
        const dataSource = isNonEmptyString(workspace.databaseSchema)
          ? this.coreDataSource
          : undefined;

        if (!isDefined(dataSource)) {
          this.logger.warn(
            `Could not retrieve a workspace data source for workspace ${workspaceId} ` +
              `(index ${index + 1}/${total}): ` +
              `databaseSchema=${JSON.stringify(workspace.databaseSchema ?? null)}`,
          );
        }

        await callback({
          workspaceId,
          databaseSchema: workspace.databaseSchema ?? undefined,
          dataSource,
          index,
          total,
          workerId,
        });
      }, authContext);

      report.success.push({ workspaceId });
    } catch (error: unknown) {
      // Deletion can also race a command or its migration-history write.
      const workspaceStillExists = await this.workspaceRepository.exists({
        where: { id: workspaceId },
      });

      if (!workspaceStillExists) {
        this.recordDeletedWorkspace({ report, workspaceId });

        return;
      }

      report.fail.push({ error: error as Error, workspaceId });
    } finally {
      await this.workspaceCacheService.evictWorkspaceFromLocalCache(
        workspaceId,
      );
    }
  }

  private recordDeletedWorkspace({
    report,
    workspaceId,
  }: {
    report: WorkspaceIteratorReport;
    workspaceId: string;
  }): void {
    this.logger.warn(
      `Skipping workspace ${workspaceId}: it has been deleted or no longer exists.`,
    );
    report.skipped.push({ workspaceId });
  }

  private async fetchWorkspaceIds(
    options: Pick<
      WorkspaceIteratorArgs,
      | 'activationStatuses'
      | 'startFromWorkspaceId'
      | 'workspaceCountLimit'
      | 'shard'
    >,
  ): Promise<string[]> {
    const activationStatuses =
      options.activationStatuses ?? DEFAULT_ACTIVATION_STATUSES;
    const shard = options.shard;

    if (isDefined(shard)) {
      if (isDefined(options.startFromWorkspaceId)) {
        throw new Error(
          'Cannot combine shard with startFromWorkspaceId in workspace iterator',
        );
      }

      if (shard.index < 0 || shard.index >= shard.total || shard.total > 256) {
        throw new Error(
          `Invalid workspace iterator shard ${shard.index}/${shard.total}`,
        );
      }
    }

    const workspaces = await this.workspaceRepository.find({
      select: ['id'],
      where: {
        activationStatus: activationStatusIn(activationStatuses),
        ...(options.startFromWorkspaceId
          ? { id: MoreThanOrEqual(options.startFromWorkspaceId) }
          : {}),
        ...(isDefined(shard)
          ? {
              id: Raw(
                (alias) =>
                  `mod(get_byte(uuid_send(${alias}), 0), :shardTotal) = :shardIndex`,
                { shardTotal: shard.total, shardIndex: shard.index },
              ),
            }
          : {}),
      },
      order: { id: 'ASC' },
      take: options.workspaceCountLimit,
    });

    return workspaces.map((workspace) => workspace.id);
  }
}
