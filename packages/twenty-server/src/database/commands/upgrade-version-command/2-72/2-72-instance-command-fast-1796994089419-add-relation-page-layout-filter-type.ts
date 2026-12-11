import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.72.0', 1796994089419)
export class AddRelationPageLayoutFilterTypeFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."pageLayoutFilterType" ADD VALUE IF NOT EXISTS 'RELATION'`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."pageLayoutFilter" ADD "targetObjectMetadataId" uuid',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_TARGET_OBJECT_METADATA_ID" ON "core"."pageLayoutFilter" ("targetObjectMetadataId") ',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."pageLayoutFilter" ADD CONSTRAINT "FK_1bb768c5a68e624ccb006daf031" FOREIGN KEY ("targetObjectMetadataId") REFERENCES "core"."objectMetadata"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "core"."pageLayoutFilter" WHERE "type" = 'RELATION'`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."pageLayoutFilter" DROP CONSTRAINT "FK_1bb768c5a68e624ccb006daf031"',
    );
    await queryRunner.query(
      'DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_TARGET_OBJECT_METADATA_ID"',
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
