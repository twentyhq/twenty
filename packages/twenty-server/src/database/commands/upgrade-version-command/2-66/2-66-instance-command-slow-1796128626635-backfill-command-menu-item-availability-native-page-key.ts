import { type DataSource, type QueryRunner } from 'typeorm';

import {
  copyCommandMenuItemAvailabilityToNativePageKeyOverride,
  removeCommandMenuItemNativePageKeyOverride,
} from 'src/database/commands/upgrade-version-command/2-66/utils/copy-command-menu-item-availability-to-native-page-key-override.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type CommandMenuItemOverridesRow = {
  id: string;
  workspaceId: string;
  overrides: unknown;
};

@RegisteredInstanceCommand('2.66.0', 1796128626635, { type: 'slow' })
export class BackfillCommandMenuItemAvailabilityNativePageKeySlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    // A later release can write 'workflows' into the old column during the steps that run before the new column exists.
    await dataSource.query(
      `UPDATE "core"."commandMenuItem"
        SET "availabilityCoreObjectName" = 'workflow',
          "availabilityNativePageKey" = 'workflows'
        WHERE "availabilityCoreObjectName" IN ('workflow', 'workflows')
          AND ("availabilityCoreObjectName" <> 'workflow'
            OR "availabilityNativePageKey" IS DISTINCT FROM 'workflows')`,
    );

    const workspaceIds = await this.rewriteOverrides({
      queryRunnerOrDataSource: dataSource,
      rewrite: copyCommandMenuItemAvailabilityToNativePageKeyOverride,
      matchedKey: 'availabilityCoreObjectName',
    });

    // Cached overrides would otherwise be written back without the new key on the next update.
    for (const workspaceId of workspaceIds) {
      await this.workspaceCacheService.flush(workspaceId, [
        'flatCommandMenuItemMaps',
      ]);
    }
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await this.rewriteOverrides({
      queryRunnerOrDataSource: queryRunner,
      rewrite: removeCommandMenuItemNativePageKeyOverride,
      matchedKey: 'availabilityNativePageKey',
    });
  }

  private async rewriteOverrides({
    queryRunnerOrDataSource,
    rewrite,
    matchedKey,
  }: {
    queryRunnerOrDataSource: DataSource | QueryRunner;
    rewrite: (overrides: unknown) => unknown;
    matchedKey: string;
  }): Promise<Set<string>> {
    const rows: CommandMenuItemOverridesRow[] =
      await queryRunnerOrDataSource.query(
        `SELECT id, "workspaceId", overrides
          FROM "core"."commandMenuItem"
          WHERE strpos(overrides::text, $1) > 0`,
        [`"${matchedKey}"`],
      );

    const workspaceIds = new Set<string>();

    for (const { id, workspaceId, overrides } of rows) {
      const rewrittenOverrides = rewrite(overrides);

      if (JSON.stringify(rewrittenOverrides) === JSON.stringify(overrides)) {
        continue;
      }

      await queryRunnerOrDataSource.query(
        'UPDATE "core"."commandMenuItem" SET overrides = $2::jsonb WHERE id = $1',
        [id, JSON.stringify(rewrittenOverrides)],
      );
      workspaceIds.add(workspaceId);
    }

    return workspaceIds;
  }
}
