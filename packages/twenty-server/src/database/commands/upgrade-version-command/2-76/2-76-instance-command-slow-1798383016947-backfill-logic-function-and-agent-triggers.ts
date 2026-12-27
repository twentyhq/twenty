import { Logger } from '@nestjs/common';

import { type DataSource, type QueryRunner } from 'typeorm';

import { BACKFILL_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY } from 'src/database/commands/upgrade-version-command/2-76/backfill-logic-function-and-agent-triggers-query.constant';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type InsertedTriggerCountRow = { workspaceId: string; triggerCount: number };

@RegisteredInstanceCommand('2.76.0', 1798383016947, { type: 'slow' })
export class BackfillLogicFunctionAndAgentTriggersSlowInstanceCommand implements SlowInstanceCommand {
  private readonly logger = new Logger(
    BackfillLogicFunctionAndAgentTriggersSlowInstanceCommand.name,
  );

  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  // Identifiers are derived from the target, so a second run inserts nothing
  async runDataMigration(dataSource: DataSource): Promise<void> {
    const insertedRows: InsertedTriggerCountRow[] = await dataSource.query(
      BACKFILL_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY,
    );

    const insertedTriggerCount = insertedRows.reduce(
      (total, { triggerCount }) => total + triggerCount,
      0,
    );

    this.logger.log(
      `Inserted ${insertedTriggerCount} trigger(s) in ${insertedRows.length} workspace(s)`,
    );

    for (const { workspaceId } of insertedRows) {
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
