import { InjectDataSource } from '@nestjs/typeorm';

import { Command } from 'nest-commander';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import {
  type AgentTriggersRow,
  buildDatabaseEventTriggerConditionTreeConversions,
  type LogicFunctionDatabaseEventTriggerRow,
} from 'src/database/commands/upgrade-version-command/2-65/utils/build-database-event-trigger-condition-tree-conversions.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@RegisteredWorkspaceCommand('2.65.0', 1795720389116)
@Command({
  name: 'upgrade:2-65:convert-trigger-conditions-to-trees',
  description:
    'Store each database event trigger condition of agents and logic functions as a tree reading fields by identifier, instead of text and bindings',
})
export class ConvertTriggerConditionsToTreesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

    // The entities stopped selecting and writing these columns in 2.78
    const agents: AgentTriggersRow[] = await this.coreDataSource.query(
      `SELECT id, triggers FROM core."agent" WHERE "workspaceId" = $1`,
      [workspaceId],
    );
    const logicFunctions: LogicFunctionDatabaseEventTriggerRow[] =
      await this.coreDataSource.query(
        `SELECT id, "databaseEventTriggerSettings" FROM core."logicFunction"
         WHERE "workspaceId" = $1 AND "databaseEventTriggerSettings" IS NOT NULL`,
        [workspaceId],
      );

    const { agentsToUpdate, logicFunctionsToUpdate, textConditionOwnerIds } =
      buildDatabaseEventTriggerConditionTreeConversions({
        agents,
        logicFunctions,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      });

    if (isNonEmptyArray(textConditionOwnerIds)) {
      this.logger.warn(
        `Workspace ${workspaceId}: trigger condition(s) of ${textConditionOwnerIds.join(', ')} do not compile and keep their text`,
      );
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: updating ${agentsToUpdate.length} agent(s) and ${logicFunctionsToUpdate.length} logic function(s)`,
    );

    if (
      options.dryRun ||
      (!isNonEmptyArray(agentsToUpdate) &&
        !isNonEmptyArray(logicFunctionsToUpdate))
    ) {
      return;
    }

    await this.coreDataSource.transaction(async (entityManager) => {
      await entityManager.query(
        `UPDATE core."agent" AS agent
         SET triggers = conversion.triggers, "updatedAt" = now()
         FROM jsonb_to_recordset($1::jsonb) AS conversion(id uuid, triggers jsonb)
         WHERE agent.id = conversion.id`,
        [JSON.stringify(agentsToUpdate)],
      );
      await entityManager.query(
        `UPDATE core."logicFunction" AS "logicFunction"
         SET "databaseEventTriggerSettings" = conversion."databaseEventTriggerSettings", "updatedAt" = now()
         FROM jsonb_to_recordset($1::jsonb) AS conversion(id uuid, "databaseEventTriggerSettings" jsonb)
         WHERE "logicFunction".id = conversion.id`,
        [JSON.stringify(logicFunctionsToUpdate)],
      );
    });
  }
}
