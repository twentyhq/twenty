import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

@RegisteredInstanceCommand('2.72.0', 1796688631978, { type: 'slow' })
export class MoveViewIsPrivateOverridesToColumnSlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    await dataSource.query(
      `UPDATE "core"."view" AS "view" SET
        "isPrivate" = COALESCE(
          ("view"."overrides" -> (
            SELECT "application"."universalIdentifier"::text
            FROM "core"."workspace" AS "workspace"
            JOIN "core"."application" AS "application"
              ON "application"."id" = "workspace"."workspaceCustomApplicationId"
            WHERE "workspace"."id" = "view"."workspaceId"
          ) ->> 'isPrivate')::boolean,
          ("view"."overrides" -> (
            SELECT "application"."universalIdentifier"::text
            FROM "core"."application" AS "application"
            WHERE "application"."id" = "view"."applicationId"
          ) ->> 'isPrivate')::boolean,
          ("view"."overrides" ->> 'isPrivate')::boolean,
          "view"."isPrivate"
        ),
        "overrides" = CASE
          WHEN "view"."overrides" ? 'isPrivate' THEN "view"."overrides" - 'isPrivate'
          ELSE (
            SELECT jsonb_object_agg(
              "author",
              CASE
                WHEN jsonb_typeof("entry") = 'object' THEN "entry" - 'isPrivate'
                ELSE "entry"
              END
            )
            FROM jsonb_each("view"."overrides") AS "authoredOverride"("author", "entry")
          )
        END
      WHERE jsonb_typeof("view"."overrides") = 'object'
        AND (
          "view"."overrides" ? 'isPrivate'
          OR EXISTS (
            SELECT 1
            FROM jsonb_each("view"."overrides") AS "authoredOverride"("author", "entry")
            WHERE jsonb_typeof("entry") = 'object' AND "entry" ? 'isPrivate'
          )
        )`,
    );

    const viewWithOverridesRows: WorkspaceIdRow[] = await dataSource.query(
      `SELECT DISTINCT "workspaceId"
        FROM "core"."view"
        WHERE jsonb_typeof("overrides") = 'object'`,
    );

    for (const { workspaceId } of viewWithOverridesRows) {
      await this.workspaceCacheService.flush(workspaceId, ['flatViewMaps']);
    }
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    return;
  }
}
