import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

@RegisteredInstanceCommand('2.67.0', 1796128626635, { type: 'slow' })
export class BackfillCommandMenuItemAvailabilityNativePageKeySlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const movedRows: WorkspaceIdRow[] = await dataSource.query(
      `WITH moved AS (
        UPDATE "core"."commandMenuItem"
          SET "availabilityNativePageKey" = CASE "availabilityCoreObjectName"
            WHEN 'agents' THEN 'agents'
            ELSE 'workflows'
          END
          WHERE "availabilityCoreObjectName" IN ('workflows', 'agents')
          RETURNING "workspaceId"
      ) SELECT DISTINCT "workspaceId" FROM moved`,
    );

    await dataSource.query(
      `UPDATE "core"."commandMenuItem"
        SET "availabilityNativePageKey" = 'workflows'
        WHERE "availabilityCoreObjectName" = 'workflow'
          AND "availabilityNativePageKey" IS DISTINCT FROM 'workflows'`,
    );

    const overriddenRows: WorkspaceIdRow[] = await dataSource.query(
      `WITH synced AS (
        UPDATE "core"."commandMenuItem"
          SET "overrides" = "overrides"
          WHERE strpos("overrides"::text, '"availabilityCoreObjectName"') > 0
            OR strpos("overrides"::text, '"availabilityNativePageKey"') > 0
          RETURNING "workspaceId"
      ) SELECT DISTINCT "workspaceId" FROM synced`,
    );

    const workspaceIds = new Set(
      [...movedRows, ...overriddenRows].map(({ workspaceId }) => workspaceId),
    );

    for (const workspaceId of workspaceIds) {
      await this.workspaceCacheService.flush(workspaceId, [
        'flatCommandMenuItemMaps',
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
