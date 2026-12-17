import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.73.0', 1797249569499)
export class AddRelationPageLayoutFilterTypeFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."pageLayoutFilterType" ADD VALUE IF NOT EXISTS 'RELATION'`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."pageLayoutFilter" ADD "targetObjectMetadataId" uuid',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "core"."pageLayoutFilter" WHERE "type" = 'RELATION'`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."pageLayoutFilter" DROP COLUMN "targetObjectMetadataId"',
    );
    await queryRunner.query(
      `CREATE TYPE "core"."pageLayoutFilterType_old" AS ENUM('DATE', 'SELECT')`,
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
