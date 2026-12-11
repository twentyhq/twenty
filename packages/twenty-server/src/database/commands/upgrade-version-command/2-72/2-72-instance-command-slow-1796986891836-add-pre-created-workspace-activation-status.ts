import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

@RegisteredInstanceCommand('2.72.0', 1796986891836, { type: 'slow' })
export class AddPreCreatedWorkspaceActivationStatusSlowInstanceCommand
  implements SlowInstanceCommand
{
  async runDataMigration(_dataSource: DataSource): Promise<void> {}

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."workspace_activationStatus_enum" ADD VALUE IF NOT EXISTS 'PRE_CREATED'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "core"."workspace" SET "activationStatus" = 'SUSPENDED' WHERE "activationStatus" = 'PRE_CREATED'`,
    );
  }
}
