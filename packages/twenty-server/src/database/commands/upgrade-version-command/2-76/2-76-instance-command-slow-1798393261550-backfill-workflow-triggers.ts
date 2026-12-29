import { Logger } from '@nestjs/common';

import { type DataSource, type QueryRunner } from 'typeorm';

import { backfillWorkflowTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-workflow-triggers.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const MAX_LOGGED_WORKSPACE_IDS = 50;

@RegisteredInstanceCommand('2.76.0', 1798393261550, { type: 'slow' })
export class BackfillWorkflowTriggersSlowInstanceCommand implements SlowInstanceCommand {
  private readonly logger = new Logger(
    BackfillWorkflowTriggersSlowInstanceCommand.name,
  );

  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const {
      insertedTriggerCountByWorkspaceId,
      skippedWorkflowVersionCountByReason,
      workspaceIdsOfSkippedWorkflowVersions,
    } = await backfillWorkflowTriggers(dataSource);

    const insertedTriggerCount = [
      ...insertedTriggerCountByWorkspaceId.values(),
    ].reduce((total, triggerCount) => total + triggerCount, 0);

    this.logger.log(
      `Inserted ${insertedTriggerCount} workflow trigger(s) in ${insertedTriggerCountByWorkspaceId.size} workspace(s)`,
    );

    if (workspaceIdsOfSkippedWorkflowVersions.length > 0) {
      this.logger.warn(
        `${workspaceIdsOfSkippedWorkflowVersions.length} workspace(s) hold an active workflow whose automated trigger gets no trigger row (${JSON.stringify(Object.fromEntries(skippedWorkflowVersionCountByReason))}): ${workspaceIdsOfSkippedWorkflowVersions.slice(0, MAX_LOGGED_WORKSPACE_IDS).join(', ')}`,
      );
    }

    for (const workspaceId of insertedTriggerCountByWorkspaceId.keys()) {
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
