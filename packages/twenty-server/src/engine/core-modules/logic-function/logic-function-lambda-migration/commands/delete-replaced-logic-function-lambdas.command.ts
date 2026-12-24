import { setTimeout } from 'timers/promises';

import { Command, Option } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';

import {
  ProvisionedWorkspaceCommandRunner,
  type ProvisionedWorkspaceCommandOptions,
} from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const DEFAULT_DELETIONS_PER_SECOND = 2;
// AWS allows 15 management requests per second for the whole account, live traffic included.
const MAX_DELETIONS_PER_SECOND = 5;

type DeleteReplacedLogicFunctionLambdasCommandOptions =
  ProvisionedWorkspaceCommandOptions & { deletionsPerSecond?: number };

@Command({
  name: 'logic-function:delete-replaced-lambdas',
  description:
    'Delete the Lambdas of logic functions that now run on the shared Lambda of their application',
})
export class DeleteReplacedLogicFunctionLambdasCommand extends ProvisionedWorkspaceCommandRunner<DeleteReplacedLogicFunctionLambdasCommandOptions> {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly logicFunctionDriverFactory: LogicFunctionDriverFactory,
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super(workspaceIteratorService);
  }

  @Option({
    flags: '--deletions-per-second [count]',
    description: `Lambdas deleted per second, ${DEFAULT_DELETIONS_PER_SECOND} by default and ${MAX_DELETIONS_PER_SECOND} at most`,
    required: false,
  })
  parseDeletionsPerSecond(value: string): number {
    const deletionsPerSecond = Number(value);

    if (
      !(deletionsPerSecond > 0) ||
      deletionsPerSecond > MAX_DELETIONS_PER_SECOND
    ) {
      throw new Error(
        `Deletions per second must be above 0 and at most ${MAX_DELETIONS_PER_SECOND}`,
      );
    }

    return deletionsPerSecond;
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs<DeleteReplacedLogicFunctionLambdasCommandOptions>): Promise<void> {
    if (
      !(await this.logicFunctionExecutorService.isApplicationExecutorEnabled(
        workspaceId,
      ))
    ) {
      return;
    }

    const driver = this.logicFunctionDriverFactory.getCurrentDriver();
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    for (const { id: applicationId, name } of Object.values(
      flatApplicationMaps.byId,
    ).filter(isDefined)) {
      const replacedLogicFunctions = await driver.findReplacedLogicFunctions({
        workspaceId,
        applicationId,
      });

      if (replacedLogicFunctions.length === 0) {
        continue;
      }

      if (options.dryRun !== true) {
        for (const flatLogicFunction of replacedLogicFunctions) {
          await driver.delete(flatLogicFunction);
          await setTimeout(
            1_000 /
              (options.deletionsPerSecond ?? DEFAULT_DELETIONS_PER_SECOND),
          );
        }
      }

      this.logger.log(
        `${options.dryRun ? 'Would delete' : 'Deleted'} ${replacedLogicFunctions.length} Lambda(s) of application "${name}" (${applicationId}) in workspace ${workspaceId}`,
      );
    }
  }
}
