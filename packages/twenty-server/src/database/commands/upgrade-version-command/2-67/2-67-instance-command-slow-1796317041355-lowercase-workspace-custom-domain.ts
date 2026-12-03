import { type DataSource, type QueryRunner } from 'typeorm';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

type WorkspaceIdRow = { id: string };

@RegisteredInstanceCommand('2.67.0', 1796317041355, { type: 'slow' })
export class LowercaseWorkspaceCustomDomainSlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(private readonly coreEntityCacheService: CoreEntityCacheService) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    // Rows whose lowercase form is shared with another workspace would break
    // the unique constraint; they are left for manual resolution.
    await dataSource.query(
      `UPDATE "core"."workspace" AS "workspace"
          SET "customDomain" = lower("workspace"."customDomain")
        WHERE "workspace"."customDomain" <> lower("workspace"."customDomain")
          AND NOT EXISTS (
            SELECT 1 FROM "core"."workspace" AS "other"
             WHERE "other"."id" <> "workspace"."id"
               AND lower("other"."customDomain") = lower("workspace"."customDomain")
          )`,
    );

    // Invalidating every custom-domain workspace, not only the updated rows,
    // keeps a rerun after a partial failure able to clear stale entries.
    const workspacesWithCustomDomain: WorkspaceIdRow[] = await dataSource.query(
      `SELECT "id" FROM "core"."workspace" WHERE "customDomain" IS NOT NULL`,
    );

    for (const { id } of workspacesWithCustomDomain) {
      await this.coreEntityCacheService.invalidate('workspaceEntity', id);
    }
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    return;
  }
}
