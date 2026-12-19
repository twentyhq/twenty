import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

@RegisteredInstanceCommand('2.73.0', 1797370885000, { type: 'slow' })
export class AddViewGroupFieldValueUniqueConstraintSlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(
    dataSource: Pick<DataSource | QueryRunner, 'query'>,
  ): Promise<void> {
    // Keeps the group the view's application declared, which a sync creates after the generated one.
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

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."viewGroup" ADD CONSTRAINT "IDX_VIEW_GROUP_VIEW_ID_FIELD_VALUE_UNIQUE" UNIQUE ("viewId", "fieldValue") DEFERRABLE INITIALLY DEFERRED',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."viewGroup" DROP CONSTRAINT "IDX_VIEW_GROUP_VIEW_ID_FIELD_VALUE_UNIQUE"',
    );
  }
}
