import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798402285339)
export class AddRouteTriggerTypeFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."trigger_type_enum" ADD VALUE IF NOT EXISTS 'ROUTE'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "core"."trigger" WHERE "type" = 'ROUTE'`,
    );
    await queryRunner.query(
      `CREATE TYPE "core"."trigger_type_enum_old" AS ENUM('CRON', 'DATABASE_EVENT', 'APP_EVENT')`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."trigger" ALTER COLUMN "type" TYPE "core"."trigger_type_enum_old" USING "type"::"text"::"core"."trigger_type_enum_old"',
    );
    await queryRunner.query('DROP TYPE "core"."trigger_type_enum"');
    await queryRunner.query(
      'ALTER TYPE "core"."trigger_type_enum_old" RENAME TO "trigger_type_enum"',
    );
  }
}
