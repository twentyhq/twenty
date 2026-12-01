import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

const nativePageKeyFromCoreObjectNameSql = (entry: string) =>
  `CASE WHEN ${entry}->>'availabilityCoreObjectName' IN ('workflow', 'workflows') THEN 'workflows' END`;

@RegisteredInstanceCommand('2.66.0', 1796128626635, { type: 'slow' })
export class BackfillCommandMenuItemAvailabilityNativePageKeySlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const normalizedRows: WorkspaceIdRow[] = await dataSource.query(
      `WITH normalized AS (
        UPDATE "core"."commandMenuItem"
          SET "availabilityNativePageKey" = CASE "availabilityCoreObjectName"
            WHEN 'agents' THEN 'agents'
            ELSE 'workflows'
          END
          WHERE "availabilityCoreObjectName" IN ('workflows', 'agents')
          RETURNING "workspaceId"
      ) SELECT DISTINCT "workspaceId" FROM normalized`,
    );

    await dataSource.query(
      `UPDATE "core"."commandMenuItem"
        SET "availabilityNativePageKey" = 'workflows'
        WHERE "availabilityCoreObjectName" = 'workflow'
          AND "availabilityNativePageKey" IS DISTINCT FROM 'workflows'`,
    );

    const overriddenRows: WorkspaceIdRow[] = await dataSource.query(
      `WITH copied AS (
        UPDATE "core"."commandMenuItem" SET "overrides" = CASE
          WHEN "overrides" ? 'availabilityCoreObjectName'
            THEN jsonb_build_object('availabilityNativePageKey', ${nativePageKeyFromCoreObjectNameSql('"overrides"')}) || "overrides"
          ELSE (
            SELECT jsonb_object_agg(
              "author",
              CASE
                WHEN jsonb_typeof("entry") = 'object' AND "entry" ? 'availabilityCoreObjectName'
                  THEN jsonb_build_object('availabilityNativePageKey', ${nativePageKeyFromCoreObjectNameSql('"entry"')}) || "entry"
                ELSE "entry"
              END
            )
            FROM jsonb_each("overrides") AS "authoredOverride"("author", "entry")
          )
        END
        WHERE jsonb_typeof("overrides") = 'object'
          AND (
            "overrides" ? 'availabilityCoreObjectName'
            OR EXISTS (
              SELECT 1
              FROM jsonb_each("overrides") AS "authoredOverride"("author", "entry")
              WHERE jsonb_typeof("entry") = 'object' AND "entry" ? 'availabilityCoreObjectName'
            )
          )
        RETURNING "workspaceId"
      ) SELECT DISTINCT "workspaceId" FROM copied`,
    );

    const workspaceIds = new Set(
      [...normalizedRows, ...overriddenRows].map(
        ({ workspaceId }) => workspaceId,
      ),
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

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "core"."commandMenuItem" SET "overrides" = CASE
        WHEN "overrides" ? 'availabilityCoreObjectName' OR "overrides" ? 'availabilityNativePageKey'
          THEN "overrides" - 'availabilityNativePageKey'
        ELSE (
          SELECT jsonb_object_agg(
            "author",
            CASE
              WHEN jsonb_typeof("entry") = 'object' THEN "entry" - 'availabilityNativePageKey'
              ELSE "entry"
            END
          )
          FROM jsonb_each("overrides") AS "authoredOverride"("author", "entry")
        )
      END
      WHERE jsonb_typeof("overrides") = 'object'
        AND (
          "overrides" ? 'availabilityNativePageKey'
          OR EXISTS (
            SELECT 1
            FROM jsonb_each("overrides") AS "authoredOverride"("author", "entry")
            WHERE jsonb_typeof("entry") = 'object' AND "entry" ? 'availabilityNativePageKey'
          )
        )`,
    );
  }
}
