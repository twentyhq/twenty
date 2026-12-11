import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.72.0', 1796921582783)
export class AddSelectPageLayoutFilterTypeFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."pageLayoutFilterType" ADD VALUE IF NOT EXISTS 'SELECT'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "core"."pageLayoutFilter" WHERE "type" = 'SELECT'`,
    );
    await queryRunner.query(
      `CREATE TYPE "core"."pageLayoutFilterType_old" AS ENUM('DATE')`,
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
