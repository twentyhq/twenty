import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

@RegisteredInstanceCommand('2.74.0', 1797528172939, { type: 'slow' })
export class BackfillRoleCanAccessAllApplicationsSlowInstanceCommand implements SlowInstanceCommand {
  // Existing users and API keys keep every app; agents never had app tools
  async runDataMigration(dataSource: DataSource): Promise<void> {
    await dataSource.query(
      `UPDATE "core"."role" SET "canAccessAllApplications" = true
       WHERE NOT (
         "canBeAssignedToAgents" = true
         AND "canBeAssignedToUsers" = false
         AND "canBeAssignedToApiKeys" = false
       )`,
    );
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    return;
  }
}
