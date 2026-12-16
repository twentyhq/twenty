import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.73.0', 1797356699456)
export class AddBooleanPageLayoutFilterTypeFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."pageLayoutFilterType" ADD VALUE IF NOT EXISTS 'BOOLEAN'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "core"."pageLayoutFilter" WHERE "type" = 'BOOLEAN'`,
    );
    await queryRunner.query(
      `CREATE TYPE "core"."pageLayoutFilterType_old" AS ENUM('DATE', 'SELECT', 'RELATION', 'NUMBER', 'TEXT')`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."pageLayoutFilter" ALTER COLUMN "type" TYPE "core"."pageLayoutFilterType_old" USING "type"::"text"::"core"."pageLayoutFilterType_old"',
    );
    await queryRunner.query('DROP TYPE "core"."pageLayoutFilterType"');
    await queryRunner.query(
      'ALTER TYPE "core"."pageLayoutFilterType_old" RENAME TO "pageLayoutFilterType"',
    );
  }
}
