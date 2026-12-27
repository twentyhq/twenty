import { Logger } from '@nestjs/common';

import { type DataSource, type QueryRunner } from 'typeorm';

import { backfillLogicFunctionAndAgentTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-logic-function-and-agent-triggers.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const MAX_LOGGED_WORKSPACE_IDS = 50;

@RegisteredInstanceCommand('2.76.0', 1798383016947, { type: 'slow' })
export class BackfillLogicFunctionAndAgentTriggersSlowInstanceCommand implements SlowInstanceCommand {
  private readonly logger = new Logger(
    BackfillLogicFunctionAndAgentTriggersSlowInstanceCommand.name,
  );

  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const {
      insertedTriggerCountByWorkspaceId,
      workspaceIdsOfUncompiledConditions,
    } = await backfillLogicFunctionAndAgentTriggers(dataSource);

    const insertedTriggerCount = [
      ...insertedTriggerCountByWorkspaceId.values(),
    ].reduce((total, triggerCount) => total + triggerCount, 0);

    this.logger.log(
      `Inserted ${insertedTriggerCount} trigger(s) in ${insertedTriggerCountByWorkspaceId.size} workspace(s)`,
    );

    if (workspaceIdsOfUncompiledConditions.length > 0) {
      this.logger.warn(
        `${workspaceIdsOfUncompiledConditions.length} workspace(s) hold a record event trigger whose text condition does not compile, which gets no trigger row: ${workspaceIdsOfUncompiledConditions.slice(0, MAX_LOGGED_WORKSPACE_IDS).join(', ')}`,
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
