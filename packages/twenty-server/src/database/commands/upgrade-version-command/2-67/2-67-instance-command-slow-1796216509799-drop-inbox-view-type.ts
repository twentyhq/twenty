import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

@RegisteredInstanceCommand('2.67.0', 1796216509799, { type: 'slow' })
export class DropInboxViewTypeSlowInstanceCommand implements SlowInstanceCommand {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const convertedRows: WorkspaceIdRow[] = await dataSource.query(
      `WITH converted AS (
        UPDATE "core"."view"
          SET "type" = 'LIST'
          WHERE "type"::text = 'INBOX'
          RETURNING "workspaceId"
      ) SELECT DISTINCT "workspaceId" FROM converted`,
    );

    const convertedOverrideRows: WorkspaceIdRow[] = await dataSource.query(
      `WITH converted AS (
        UPDATE "core"."view"
          SET "overrides" = (
            SELECT jsonb_object_agg(
              "authoredOverride"."key",
              CASE
                WHEN "authoredOverride"."value"->>'type' = 'INBOX'
                  THEN jsonb_set("authoredOverride"."value", '{type}', '"LIST"')
                ELSE "authoredOverride"."value"
              END
            )
            FROM jsonb_each("overrides") AS "authoredOverride"
          )
          WHERE jsonb_path_exists("overrides", '$.*.type ? (@ == "INBOX")')
          RETURNING "workspaceId"
      ) SELECT DISTINCT "workspaceId" FROM converted`,
    );

    const workspaceIds = new Set(
      [...convertedRows, ...convertedOverrideRows].map(
        ({ workspaceId }) => workspaceId,
      ),
    );

    for (const workspaceId of workspaceIds) {
      await this.workspaceCacheService.flush(workspaceId, ['flatViewMaps']);
    }
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."view" DROP CONSTRAINT IF EXISTS "CHK_VIEW_CALENDAR_INTEGRITY"',
    );
    await queryRunner.query(
      "CREATE TYPE \"core\".\"view_type_enum_old\" AS ENUM('TABLE', 'KANBAN', 'CALENDAR', 'LIST', 'FIELDS_WIDGET', 'TABLE_WIDGET', 'KANBAN_WIDGET', 'LIST_WIDGET', 'CALENDAR_WIDGET')",
    );
    await queryRunner.query(
      'ALTER TABLE "core"."view" ALTER COLUMN "type" DROP DEFAULT',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."view" ALTER COLUMN "type" TYPE "core"."view_type_enum_old" USING "type"::"text"::"core"."view_type_enum_old"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."view" ALTER COLUMN "type" SET DEFAULT \'TABLE\'',
    );
    await queryRunner.query('DROP TYPE "core"."view_type_enum"');
    await queryRunner.query(
      'ALTER TYPE "core"."view_type_enum_old" RENAME TO "view_type_enum"',
    );
    await queryRunner.query(
      `ALTER TABLE "core"."view" ADD CONSTRAINT "CHK_VIEW_CALENDAR_INTEGRITY" CHECK ("type" NOT IN ('CALENDAR', 'CALENDAR_WIDGET') OR ("calendarLayout" IS NOT NULL AND "calendarFieldMetadataId" IS NOT NULL))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."view_type_enum" ADD VALUE IF NOT EXISTS 'INBOX' AFTER 'LIST'`,
    );
  }
}
