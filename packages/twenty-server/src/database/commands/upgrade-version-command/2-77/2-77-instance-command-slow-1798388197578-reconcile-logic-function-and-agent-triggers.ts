import { Logger } from '@nestjs/common';

import { type DataSource, type QueryRunner } from 'typeorm';

import { reconcileLogicFunctionAndAgentTriggers } from 'src/database/commands/upgrade-version-command/2-77/utils/reconcile-logic-function-and-agent-triggers.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// Workers of 2.76 dispatched from the legacy stores and, while 2.76 rolled out, those of 2.75 changed
// a function or an agent without writing its rows. Once this is recorded, the rows are what fires
@RegisteredInstanceCommand('2.77.0', 1798388197578, { type: 'slow' })
export class ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand implements SlowInstanceCommand {
  private readonly logger = new Logger(
    ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand.name,
  );

  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const {
      changedTriggerCounts: { inserted, updated, deleted },
      changedWorkspaceIds,
      legacyTriggersWithoutRow,
    } = await reconcileLogicFunctionAndAgentTriggers(dataSource);

    this.logger.log(
      `Inserted ${inserted}, updated ${updated} and deleted ${deleted} trigger(s) in ${changedWorkspaceIds.length} workspace(s)`,
    );

    for (const {
      reason,
      triggerCount,
      workspaceCount,
      workspaceIds,
    } of legacyTriggersWithoutRow) {
      this.logger.warn(
        `${triggerCount} trigger(s) of logic functions and agents in ${workspaceCount} workspace(s) have no trigger row and no longer fire, because ${reason}: ${workspaceIds.join(', ')}`,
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
