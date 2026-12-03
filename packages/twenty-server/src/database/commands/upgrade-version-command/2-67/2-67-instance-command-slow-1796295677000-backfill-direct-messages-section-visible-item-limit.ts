import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

@RegisteredInstanceCommand('2.67.0', 1796295677000, { type: 'slow' })
export class BackfillDirectMessagesSectionVisibleItemLimitSlowInstanceCommand implements SlowInstanceCommand {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const updatedRows: WorkspaceIdRow[] = await dataSource.query(
      `WITH updated AS (
        UPDATE "core"."navigationMenuItem"
          SET "visibleItemLimit" = 10
          WHERE "builtInSectionKey" = 'aiChatDirectMessages'
            AND "visibleItemLimit" IS NULL
          RETURNING "workspaceId"
      ) SELECT DISTINCT "workspaceId" FROM updated`,
    );

    for (const { workspaceId } of updatedRows) {
      await this.workspaceCacheService.flush(workspaceId, [
        'flatNavigationMenuItemMaps',
      ]);
    }
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    return;
  }
}
