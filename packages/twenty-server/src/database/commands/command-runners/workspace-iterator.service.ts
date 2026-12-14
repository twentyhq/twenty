import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import chalk from 'chalk';
import { isNonEmptyString } from '@sniptt/guards';
import {
  PROVISIONED_WORKSPACE_ACTIVATION_STATUSES,
  WorkspaceActivationStatus,
} from 'twenty-shared/workspace';
import { isDefined } from 'twenty-shared/utils';
import { DataSource, MoreThanOrEqual, Raw, Repository } from 'typeorm';

import { CommandShutdownService } from 'src/database/commands/command-runners/command-shutdown.service';
import { activationStatusIn } from 'src/database/commands/command-runners/utils/activation-status-in.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationRunnerException } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-runner.exception';

export type WorkspaceIteratorShard = {
  index: number;
  total: number;
};

export type WorkspaceIteratorArgs = {
  workspaceIds?: string[];
  activationStatuses?: WorkspaceActivationStatus[];
  startFromWorkspaceId?: string;
  workspaceCountLimit?: number;
  shard?: WorkspaceIteratorShard;
  concurrency?: number;
  dryRun?: boolean;
  callback: (context: WorkspaceIteratorContext) => Promise<void>;
};

export type WorkspaceIteratorContext = {
  workspaceId: string;
  databaseSchema?: string;
  dataSource?: DataSource;
  index: number;
  total: number;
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

    const workspaceIdsToProcess = isDefined(options.workspaceIds)
      ? options.workspaceIds
      : await this.fetchWorkspaceIds(options);

    if (options.dryRun) {
      this.logger.log(chalk.yellow('Dry run mode: No changes will be applied'));
    }

    let nextIndex = 0;
    let fatalError: { error: unknown } | undefined;

    const canStartNextWorkspace = (): boolean => {
      if (nextIndex >= workspaceIdsToProcess.length || isDefined(fatalError)) {
        return false;
      }

      if (this.commandShutdownService.isShutdownRequested()) {
        if (!report.interrupted) {
          this.logger.warn(
            `Shutdown requested, stopping before workspace ${workspaceIdsToProcess[nextIndex]}. ` +
              `${workspaceIdsToProcess.length - nextIndex} workspace(s) left untouched.`,
          );

          report.interrupted = true;
        }

        return false;
      }

      return true;
    };

    const runWorker = async (): Promise<void> => {
      while (canStartNextWorkspace()) {
        const index = nextIndex++;

        try {
          await this.processWorkspace({
            workspaceId: workspaceIdsToProcess[index],
            index,
            total: workspaceIdsToProcess.length,
            report,
            callback,
          });
        } catch (error) {
          fatalError ??= { error };
        }
      }
    };

    // Workers never reject, so a fatal error waits for in-flight workspaces before surfacing.
    await Promise.all(
      Array.from({ length: options.concurrency ?? 1 }, runWorker),
    );

    if (isDefined(fatalError)) {
      throw fatalError.error;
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

    return report;
  }

  private async processWorkspace({
    workspaceId,
    index,
    total,
    report,
    callback,
  }: {
    workspaceId: string;
    index: number;
    total: number;
    report: WorkspaceIteratorReport;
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
