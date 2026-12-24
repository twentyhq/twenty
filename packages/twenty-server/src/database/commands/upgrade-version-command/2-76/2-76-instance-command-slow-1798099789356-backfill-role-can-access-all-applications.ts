import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkspaceIdRow = { workspaceId: string };

@RegisteredInstanceCommand('2.76.0', 1798099789356, { type: 'slow' })
export class BackfillRoleCanAccessAllApplicationsSlowInstanceCommand implements SlowInstanceCommand {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  // Agents never had app tools, and base-access roles must not grant apps to every member they back
  async runDataMigration(dataSource: DataSource): Promise<void> {
    const updatedRows: WorkspaceIdRow[] = await dataSource.query(
      `WITH updated AS (
        UPDATE "core"."role" SET "canAccessAllApplications" = false
          WHERE "canAccessAllApplications" = true
            AND (
              "isSystemSideEffect" = true
              OR (
                "canBeAssignedToAgents" = true
                AND "canBeAssignedToUsers" = false
                AND "canBeAssignedToApiKeys" = false
              )
            )
          RETURNING "workspaceId"
      ) SELECT DISTINCT "workspaceId" FROM updated`,
    );

    for (const { workspaceId } of updatedRows) {
      await this.workspaceCacheService.flush(workspaceId, [
        'flatRoleMaps',
        'rolesAccess',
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
