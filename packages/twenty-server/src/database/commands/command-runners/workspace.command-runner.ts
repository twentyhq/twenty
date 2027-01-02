import { readFileSync } from 'fs';

import { isNonEmptyString } from '@sniptt/guards';
import chalk from 'chalk';
import { isDefined, isNonEmptyArray, isValidUuid } from 'twenty-shared/utils';
import { CommandRunner, Option } from 'nest-commander';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { type DataSource } from 'typeorm';

import { WorkspaceCommandRunnerException } from 'src/database/commands/command-runners/workspace-command-runner.exception';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { CommandLogger } from 'src/database/commands/logger';

export type WorkspaceCommandOptions = {
  workspaceId?: Set<string>;
  exceptWorkspaceIdsFile?: Set<string>;
  startFromWorkspaceId?: string;
  workspaceCountLimit?: number;
  dryRun?: boolean;
  verbose?: boolean;
};

export type RunOnWorkspaceArgs<
  TOptions extends WorkspaceCommandOptions = WorkspaceCommandOptions,
> = {
  options: TOptions;
  workspaceId: string;
  dataSource?: DataSource;
  index: number;
  total: number;
};

export abstract class WorkspaceCommandRunner<
  Options extends WorkspaceCommandOptions = WorkspaceCommandOptions,
> extends CommandRunner {
  protected logger: CommandLogger;

  constructor(
    protected readonly workspaceIteratorService: Pick<
      WorkspaceIteratorService,
      'listenToShutdownSignals' | 'iterate'
    >,
    protected readonly activationStatuses: WorkspaceActivationStatus[],
  ) {
    super();
    this.logger = new CommandLogger({
      verbose: false,
      constructorName: this.constructor.name,
    });
  }

  @Option({
    flags: '-d, --dry-run',
    description: 'Simulate the command without making actual changes',
    required: false,
  })
  parseDryRun(): boolean {
    return true;
  }

  @Option({
    flags: '-v, --verbose',
    description: 'Verbose output',
    required: false,
  })
  parseVerbose(): boolean {
    return true;
  }

  @Option({
    flags: '--start-from-workspace-id [workspace_id]',
    description:
      'Start from a specific workspace id. Workspaces are processed in ascending order of id.',
    required: false,
  })
  parseStartFromWorkspaceId(val: string): string {
    return val;
  }

  @Option({
    flags: '--workspace-count-limit [count]',
    description:
      'Limit the number of workspaces to process. Workspaces are processed in ascending order of id.',
    required: false,
  })
  parseWorkspaceCountLimit(val: string): number {
    const limit = parseInt(val);

    if (isNaN(limit)) {
      throw new Error('Workspace count limit must be a number');
    }

    if (limit <= 0) {
      throw new Error('Workspace count limit must be greater than 0');
    }

    return limit;
  }

  @Option({
    flags: '-w, --workspace-id [workspace_id]',
    description:
      'workspace id. Command runs on all workspaces matching the activation statuses if not provided.',
    required: false,
  })
  parseWorkspaceId(val: string, previous?: Set<string>): Set<string> {
    const accumulator = previous ?? new Set<string>();

    accumulator.add(val);

    return accumulator;
  }

  @Option({
    flags: '--except-workspace-ids-file [path]',
    description:
      'Path to a file listing, one per line, the ids of workspaces to leave out',
    required: false,
  })
  parseExceptWorkspaceIdsFileOrThrow(path: string): Set<string> {
    const workspaceIds = readFileSync(path, 'utf8')
      .split('\n')
      .map((line) => line.trim().toLowerCase())
      .filter(isNonEmptyString);
    const invalidWorkspaceId = workspaceIds.find(
      (workspaceId) => !isValidUuid(workspaceId),
    );

    if (isDefined(invalidWorkspaceId)) {
      throw new WorkspaceCommandRunnerException({
        message: `${path} holds "${invalidWorkspaceId}", which is not a workspace id`,
        code: 'INVALID_WORKSPACE_ID',
      });
    }

    return new Set(workspaceIds);
  }

  override async run(_passedParams: string[], options: Options): Promise<void> {
    if (options.verbose) {
      this.logger = new CommandLogger({
        verbose: true,
        constructorName: this.constructor.name,
      });
    }

    this.workspaceIteratorService.listenToShutdownSignals();

    try {
      const report = await this.workspaceIteratorService.iterate({
        workspaceIds:
          options.workspaceId && options.workspaceId.size > 0
            ? Array.from(options.workspaceId)
            : undefined,
        exceptWorkspaceIds: options.exceptWorkspaceIdsFile,
        activationStatuses: this.activationStatuses,
        startFromWorkspaceId: options.startFromWorkspaceId,
        workspaceCountLimit: options.workspaceCountLimit,
        dryRun: options.dryRun,
        callback: async (context) => {
          await this.runOnWorkspace({
            options,
            workspaceId: context.workspaceId,
            dataSource: context.dataSource,
            index: context.index,
            total: context.total,
          });
        },
      });

      if (report.interrupted) {
        this.logger.warn(
          chalk.yellow(
            'Command interrupted before processing every workspace. Rerun it to process the remaining ones.',
          ),
        );
      }

      if (isNonEmptyArray(report.fail)) {
        throw new Error(
          `Command failed for ${report.fail.length} workspace(s). See the workspace errors above.`,
        );
      }

      if (!report.interrupted) {
        this.logger.log(chalk.blue('Command completed!'));
      }
    } catch (error) {
      this.logger.error(chalk.red(`Command failed`));
      throw error;
    }
  }

  public abstract runOnWorkspace(
    args: RunOnWorkspaceArgs<Options>,
  ): Promise<void>;
}
