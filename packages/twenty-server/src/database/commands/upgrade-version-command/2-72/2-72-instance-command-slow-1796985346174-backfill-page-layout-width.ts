import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

@RegisteredInstanceCommand('2.72.0', 1796985346174, { type: 'slow' })
export class BackfillPageLayoutWidthSlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const narrowPageLayoutRows: WorkspaceIdRow[] = await dataSource.query(
      `SELECT DISTINCT "workspaceId"
        FROM "core"."pageLayout"
        WHERE "isFullWidth" = false AND "width" <> 'NARROW'`,
    );

    await dataSource.query(
      `UPDATE "core"."pageLayout" SET "width" = 'NARROW'
        WHERE "isFullWidth" = false AND "width" <> 'NARROW'`,
    );

    for (const { workspaceId } of narrowPageLayoutRows) {
      await this.workspaceCacheService.flush(workspaceId, [
        'flatPageLayoutMaps',
      ]);
    }
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "core"."pageLayout" SET "isFullWidth" = ("width" <> 'NARROW')`,
    );
  }
}
