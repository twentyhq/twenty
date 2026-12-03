import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

@RegisteredInstanceCommand('2.67.0', 1796332462779, { type: 'slow' })
export class AddTypeToWorkspaceSlowInstanceCommand
  implements SlowInstanceCommand
{
  async runDataMigration(_dataSource: DataSource): Promise<void> {}

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "core"."workspace_type_enum" AS ENUM('CRM', 'APP_DEVELOPER')`,
    );
    await queryRunner.query(
      `ALTER TABLE "core"."workspace" ADD "type" "core"."workspace_type_enum" NOT NULL DEFAULT 'CRM'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."workspace" DROP COLUMN "type"',
    );
    await queryRunner.query('DROP TYPE "core"."workspace_type_enum"');
  }
}
