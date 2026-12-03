import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

@RegisteredInstanceCommand('2.67.0', 1796319750000, { type: 'slow' })
export class BackfillDirectMessagesSectionVisibleItemLimitSlowInstanceCommand implements SlowInstanceCommand {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    await dataSource.query(
      `UPDATE "core"."navigationMenuItem"
        SET "visibleItemLimit" = 10
        WHERE "builtInSectionKey" = 'aiChatDirectMessages'
          AND "visibleItemLimit" IS NULL`,
    );

    const directMessagesSectionRows: WorkspaceIdRow[] = await dataSource.query(
      `SELECT DISTINCT "workspaceId"
        FROM "core"."navigationMenuItem"
        WHERE "builtInSectionKey" = 'aiChatDirectMessages'`,
    );

    for (const { workspaceId } of directMessagesSectionRows) {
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
