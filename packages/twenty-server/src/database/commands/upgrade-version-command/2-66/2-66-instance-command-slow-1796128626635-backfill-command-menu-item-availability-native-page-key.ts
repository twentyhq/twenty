import { isDefined } from 'twenty-shared/utils';
import { type DataSource, type QueryRunner } from 'typeorm';

import { copyCommandMenuItemAvailabilityToNativePageKeyOverride } from 'src/database/commands/upgrade-version-command/2-66/utils/copy-command-menu-item-availability-to-native-page-key-override.util';
import { removeCommandMenuItemNativePageKeyOverride } from 'src/database/commands/upgrade-version-command/2-66/utils/remove-command-menu-item-native-page-key-override.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const MAX_REWRITE_ATTEMPTS = 5;

type CommandMenuItemOverridesRow = {
  id: string;
  workspaceId: string;
  overrides: Record<string, unknown> | null;
};

@RegisteredInstanceCommand('2.66.0', 1796128626635, { type: 'slow' })
export class BackfillCommandMenuItemAvailabilityNativePageKeySlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const normalizedRows: { workspaceId: string }[] = await dataSource.query(
      `WITH normalized AS (
        UPDATE "core"."commandMenuItem"
          SET "availabilityCoreObjectName" = 'workflow'
          WHERE "availabilityCoreObjectName" = 'workflows'
          RETURNING "workspaceId"
      ) SELECT DISTINCT "workspaceId" FROM normalized`,
    );

    await dataSource.query(
      `UPDATE "core"."commandMenuItem"
        SET "availabilityNativePageKey" = 'workflows'
        WHERE "availabilityCoreObjectName" = 'workflow'
          AND "availabilityNativePageKey" IS DISTINCT FROM 'workflows'`,
    );

    const overriddenWorkspaceIds = await this.rewriteOverrides({
      queryRunnerOrDataSource: dataSource,
      rewrite: copyCommandMenuItemAvailabilityToNativePageKeyOverride,
      matchedKey: 'availabilityCoreObjectName',
    });

    const workspaceIds = new Set([
      ...normalizedRows.map(({ workspaceId }) => workspaceId),
      ...overriddenWorkspaceIds,
    ]);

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
    rewrite: (
      overrides: Record<string, unknown> | null,
    ) => Record<string, unknown> | null;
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
      workspaceIds.add(workspaceId);

      let currentOverrides = overrides;
      let isSettled = false;

      for (let attempt = 0; attempt < MAX_REWRITE_ATTEMPTS; attempt++) {
        const rewrittenOverrides = rewrite(currentOverrides);

        if (
          JSON.stringify(rewrittenOverrides) ===
          JSON.stringify(currentOverrides)
        ) {
          isSettled = true;
          break;
        }

        const updatedRows: { id: string }[] =
          await queryRunnerOrDataSource.query(
            `WITH updated AS (
              UPDATE "core"."commandMenuItem" SET overrides = $2::jsonb
                WHERE id = $1 AND overrides = $3::jsonb
                RETURNING id
            ) SELECT id FROM updated`,
            [
              id,
              JSON.stringify(rewrittenOverrides),
              JSON.stringify(currentOverrides),
            ],
          );

        if (updatedRows.length > 0) {
          isSettled = true;
          break;
        }

        const [freshRow]: Pick<CommandMenuItemOverridesRow, 'overrides'>[] =
          await queryRunnerOrDataSource.query(
            'SELECT overrides FROM "core"."commandMenuItem" WHERE id = $1',
            [id],
          );

        if (!isDefined(freshRow)) {
          isSettled = true;
          break;
        }

        currentOverrides = freshRow.overrides;
      }

      if (!isSettled) {
        throw new Error(
          `Overrides of command menu item ${id} kept changing during ${MAX_REWRITE_ATTEMPTS} rewrites, rerun the upgrade`,
        );
      }
    }

    return workspaceIds;
  }
}
