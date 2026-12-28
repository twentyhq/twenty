import { Logger } from '@nestjs/common';

import { type DataSource, type QueryRunner } from 'typeorm';

import { backfillRouteTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-route-triggers.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const MAX_LOGGED_WORKSPACE_IDS = 50;

@RegisteredInstanceCommand('2.76.0', 1798402536418, { type: 'slow' })
export class BackfillRouteTriggersSlowInstanceCommand implements SlowInstanceCommand {
  private readonly logger = new Logger(
    BackfillRouteTriggersSlowInstanceCommand.name,
  );

  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const {
      insertedTriggerCountByWorkspaceId,
      skippedRouteCountByReason,
      workspaceIdsOfSkippedRoutes,
    } = await backfillRouteTriggers(dataSource);

    const insertedTriggerCount = [
      ...insertedTriggerCountByWorkspaceId.values(),
    ].reduce((total, triggerCount) => total + triggerCount, 0);

    this.logger.log(
      `Inserted ${insertedTriggerCount} route trigger(s) in ${insertedTriggerCountByWorkspaceId.size} workspace(s)`,
    );

    if (workspaceIdsOfSkippedRoutes.length > 0) {
      this.logger.warn(
        `${workspaceIdsOfSkippedRoutes.length} workspace(s) hold a logic function route or an active webhook workflow that gets no trigger row (${JSON.stringify(Object.fromEntries(skippedRouteCountByReason))}): ${workspaceIdsOfSkippedRoutes.slice(0, MAX_LOGGED_WORKSPACE_IDS).join(', ')}`,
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
