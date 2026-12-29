import { Logger } from '@nestjs/common';

import { type DataSource, type QueryRunner } from 'typeorm';

import { reconcileWorkflowTriggers } from 'src/database/commands/upgrade-version-command/2-77/utils/reconcile-workflow-triggers.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const MAX_LOGGED_WORKSPACE_IDS = 50;

// Workers of 2.75 and 2.76 changed active versions without keeping the rows, which fire once this is recorded
@RegisteredInstanceCommand('2.77.0', 1798546411695, { type: 'slow' })
export class ReconcileWorkflowTriggersSlowInstanceCommand implements SlowInstanceCommand {
  private readonly logger = new Logger(
    ReconcileWorkflowTriggersSlowInstanceCommand.name,
  );

  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const {
      deletedTriggerCountByWorkspaceId,
      insertedTriggerCountByWorkspaceId,
      updatedTriggerCountByWorkspaceId,
      skippedWorkflowVersionCountByReason,
      workspaceIdsOfSkippedWorkflowVersions,
    } = await reconcileWorkflowTriggers(dataSource);

    const countTriggers = (triggerCountByWorkspaceId: Map<string, number>) =>
      [...triggerCountByWorkspaceId.values()].reduce(
        (total, triggerCount) => total + triggerCount,
        0,
      );
    const changedWorkspaceIds = new Set([
      ...deletedTriggerCountByWorkspaceId.keys(),
      ...insertedTriggerCountByWorkspaceId.keys(),
      ...updatedTriggerCountByWorkspaceId.keys(),
    ]);

    this.logger.log(
      `Deleted ${countTriggers(deletedTriggerCountByWorkspaceId)}, inserted ${countTriggers(insertedTriggerCountByWorkspaceId)} and updated ${countTriggers(updatedTriggerCountByWorkspaceId)} workflow trigger(s) in ${changedWorkspaceIds.size} workspace(s)`,
    );

    if (workspaceIdsOfSkippedWorkflowVersions.length > 0) {
      this.logger.warn(
        `${workspaceIdsOfSkippedWorkflowVersions.length} workspace(s) hold an active workflow whose trigger has no trigger row, and which no longer starts unless it is a webhook (${JSON.stringify(Object.fromEntries(skippedWorkflowVersionCountByReason))}): ${workspaceIdsOfSkippedWorkflowVersions.slice(0, MAX_LOGGED_WORKSPACE_IDS).join(', ')}`,
      );
    }

    for (const workspaceId of changedWorkspaceIds) {
      await this.workspaceCacheService.flush(workspaceId, ['flatTriggerMaps']);
    }
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    return;
  }
}
