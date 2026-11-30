import {
  type DataSource,
  type EntityManager,
  type QueryRunner,
} from 'typeorm';

import {
  type CommandMenuItemAvailabilityOverrideRename,
  renameCommandMenuItemAvailabilityOverride,
} from 'src/database/commands/upgrade-version-command/2-66/utils/rename-command-menu-item-availability-override.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const CORE_OBJECT_NAME_TO_NATIVE_PAGE_KEY: CommandMenuItemAvailabilityOverrideRename =
  {
    fromKey: 'availabilityCoreObjectName',
    toKey: 'availabilityNativePageKey',
    fromValue: 'workflow',
    toValue: 'workflows',
  };

const NATIVE_PAGE_KEY_TO_CORE_OBJECT_NAME: CommandMenuItemAvailabilityOverrideRename =
  {
    fromKey: 'availabilityNativePageKey',
    toKey: 'availabilityCoreObjectName',
    fromValue: 'workflows',
    toValue: 'workflow',
  };

@RegisteredInstanceCommand('2.66.0', 1796077840725, { type: 'slow' })
export class RenameCommandMenuItemAvailabilityCoreObjectNameToNativePageKeySlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    await this.rewriteAvailability({
      entityManager: dataSource.manager,
      rename: CORE_OBJECT_NAME_TO_NATIVE_PAGE_KEY,
    });
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."commandMenuItem" RENAME COLUMN "availabilityCoreObjectName" TO "availabilityNativePageKey"',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."commandMenuItem" RENAME COLUMN "availabilityNativePageKey" TO "availabilityCoreObjectName"',
    );
    await this.rewriteAvailability({
      entityManager: queryRunner.manager,
      rename: NATIVE_PAGE_KEY_TO_CORE_OBJECT_NAME,
    });
  }

  private async rewriteAvailability({
    entityManager,
    rename,
  }: {
    entityManager: EntityManager;
    rename: CommandMenuItemAvailabilityOverrideRename;
  }): Promise<void> {
    const [rewrittenRows]: [{ workspaceId: string }[], number] =
      await entityManager.query(
        `UPDATE "core"."commandMenuItem"
          SET "availabilityCoreObjectName" = $2
          WHERE "availabilityCoreObjectName" = $1
          RETURNING "workspaceId"`,
        [rename.fromValue, rename.toValue],
      );

    const rowsWithOverride: {
      id: string;
      workspaceId: string;
      overrides: unknown;
    }[] = await entityManager.query(
      `SELECT id, "workspaceId", overrides
        FROM "core"."commandMenuItem"
        WHERE strpos(overrides::text, $1) > 0`,
      [rename.fromKey],
    );

    for (const { id, overrides } of rowsWithOverride) {
      await entityManager.query(
        `UPDATE "core"."commandMenuItem" SET overrides = $2::jsonb WHERE id = $1`,
        [
          id,
          JSON.stringify(
            renameCommandMenuItemAvailabilityOverride({ overrides, rename }),
          ),
        ],
      );
    }

    for (const workspaceId of new Set(
      [...rewrittenRows, ...rowsWithOverride].map((row) => row.workspaceId),
    )) {
      await this.workspaceCacheService.flush(workspaceId, [
        'flatCommandMenuItemMaps',
      ]);
    }
  }
}
