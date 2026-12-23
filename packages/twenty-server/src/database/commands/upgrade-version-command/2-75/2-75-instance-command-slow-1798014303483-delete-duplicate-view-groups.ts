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
    // Inactive groups are left alone: a regrouped view keeps the application's groups for its former field.
    // The kept group inherits the workspace's position and visibility, as the application sync does.
    const workspaceWithDuplicatesRows: WorkspaceIdRow[] =
      await dataSource.query(
        `WITH "rankedViewGroup" AS (
          SELECT "viewGroup"."id",
            "viewGroup"."viewId",
            "viewGroup"."fieldValue",
            "viewGroup"."applicationId",
            "viewGroup"."isVisible",
            "viewGroup"."position",
            CASE WHEN jsonb_typeof("viewGroup"."overrides") = 'object'
              THEN "viewGroup"."overrides"
              ELSE '{}'::jsonb
            END AS "overrides",
            "workspaceApplication"."id" AS "workspaceApplicationId",
            "workspaceApplication"."universalIdentifier"::text AS "workspaceApplicationUniversalIdentifier",
            ROW_NUMBER() OVER (
              PARTITION BY "viewGroup"."viewId", "viewGroup"."fieldValue"
              ORDER BY
                ("viewGroup"."applicationId" = "view"."applicationId") DESC,
                "viewGroup"."createdAt" DESC,
                "viewGroup"."id"
            ) AS "rank"
          FROM "core"."viewGroup" AS "viewGroup"
          JOIN "core"."view" AS "view" ON "view"."id" = "viewGroup"."viewId"
          JOIN "core"."workspace" AS "workspace"
            ON "workspace"."id" = "viewGroup"."workspaceId"
          LEFT JOIN "core"."application" AS "workspaceApplication"
            ON "workspaceApplication"."id" = "workspace"."workspaceCustomApplicationId"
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
        ), "carriedCustomization" AS (
          SELECT DISTINCT ON ("keptViewGroup"."id")
            "keptViewGroup"."id",
            "keptViewGroup"."overrides",
            "keptViewGroup"."workspaceApplicationUniversalIdentifier" AS "workspaceAuthor",
            COALESCE("keptViewGroup"."overrides" -> "keptViewGroup"."workspaceApplicationUniversalIdentifier", '{}'::jsonb) AS "currentWorkspaceOverride",
            (
              (
                (
                  CASE WHEN "deletedViewGroup"."applicationId" = "deletedViewGroup"."workspaceApplicationId"
                    THEN jsonb_build_object(
                      'isVisible', "deletedViewGroup"."isVisible",
                      'position', "deletedViewGroup"."position"
                    )
                    ELSE '{}'::jsonb
                  END
                  || COALESCE("deletedViewGroup"."overrides" -> "deletedViewGroup"."workspaceApplicationUniversalIdentifier", '{}'::jsonb)
                ) - 'isActive'
              ) - ARRAY_REMOVE(ARRAY[
                CASE WHEN "deletedViewGroup"."applicationId" = "deletedViewGroup"."workspaceApplicationId"
                  AND "deletedViewGroup"."isVisible" = "keptViewGroup"."isVisible" THEN 'isVisible' END,
                CASE WHEN "deletedViewGroup"."applicationId" = "deletedViewGroup"."workspaceApplicationId"
                  AND "deletedViewGroup"."position" = "keptViewGroup"."position" THEN 'position' END
              ], NULL)
            ) || COALESCE("keptViewGroup"."overrides" -> "keptViewGroup"."workspaceApplicationUniversalIdentifier", '{}'::jsonb) AS "workspaceOverride"
          FROM "rankedViewGroup" AS "keptViewGroup"
          JOIN "rankedViewGroup" AS "deletedViewGroup"
            ON "deletedViewGroup"."viewId" = "keptViewGroup"."viewId"
            AND "deletedViewGroup"."fieldValue" = "keptViewGroup"."fieldValue"
            AND "deletedViewGroup"."rank" > 1
          WHERE "keptViewGroup"."rank" = 1
            AND "keptViewGroup"."applicationId" <> "keptViewGroup"."workspaceApplicationId"
          ORDER BY "keptViewGroup"."id", "deletedViewGroup"."rank"
        ), "updatedViewGroup" AS (
          UPDATE "core"."viewGroup" AS "viewGroup"
          SET "overrides" = "carriedCustomization"."overrides"
            || jsonb_build_object("carriedCustomization"."workspaceAuthor", "carriedCustomization"."workspaceOverride")
          FROM "carriedCustomization"
          WHERE "viewGroup"."id" = "carriedCustomization"."id"
            AND "carriedCustomization"."workspaceOverride" <> "carriedCustomization"."currentWorkspaceOverride"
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
