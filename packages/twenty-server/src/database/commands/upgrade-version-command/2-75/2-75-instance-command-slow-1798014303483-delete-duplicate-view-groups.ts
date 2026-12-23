import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

@RegisteredInstanceCommand('2.75.0', 1798014303483, { type: 'slow' })
export class DeleteDuplicateViewGroupsSlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(
    dataSource: Pick<DataSource | QueryRunner, 'query'>,
  ): Promise<void> {
    // Inactive groups are left alone: a regrouped view keeps the application's groups for its former field
    const workspaceWithDuplicatesRows: WorkspaceIdRow[] =
      await dataSource.query(
        `WITH "rankedViewGroup" AS (
          SELECT "viewGroup"."id",
            ROW_NUMBER() OVER (
              PARTITION BY "viewGroup"."viewId", "viewGroup"."fieldValue"
              ORDER BY
                ("viewGroup"."applicationId" = "view"."applicationId") DESC,
                "viewGroup"."createdAt" DESC,
                "viewGroup"."id"
            ) AS "rank"
          FROM "core"."viewGroup" AS "viewGroup"
          JOIN "core"."view" AS "view" ON "view"."id" = "viewGroup"."viewId"
          WHERE "viewGroup"."isActive"
            AND NOT EXISTS (
              SELECT 1
              FROM jsonb_each(
                CASE WHEN jsonb_typeof("viewGroup"."overrides") = 'object'
                  THEN "viewGroup"."overrides"
                  ELSE '{}'::jsonb
                END
              ) AS "authoredOverride"
              WHERE "authoredOverride"."value"->>'isActive' = 'false'
            )
        ), "deletedViewGroup" AS (
          DELETE FROM "core"."viewGroup" AS "viewGroup"
          USING "rankedViewGroup"
          WHERE "viewGroup"."id" = "rankedViewGroup"."id"
            AND "rankedViewGroup"."rank" > 1
          RETURNING "viewGroup"."workspaceId"
        )
        SELECT DISTINCT "workspaceId" FROM "deletedViewGroup"`,
      );

    for (const { workspaceId } of workspaceWithDuplicatesRows) {
      await this.workspaceCacheService.flush(workspaceId, [
        'flatViewGroupMaps',
        'flatViewMaps',
      ]);
    }
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {}

  public async down(_queryRunner: QueryRunner): Promise<void> {}
}
