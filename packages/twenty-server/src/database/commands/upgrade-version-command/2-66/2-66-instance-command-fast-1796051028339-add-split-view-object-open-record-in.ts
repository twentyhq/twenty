import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.66.0', 1796051028339)
export class AddSplitViewObjectOpenRecordInFastInstanceCommand
  implements FastInstanceCommand
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."objectMetadata_openrecordin_enum" ADD VALUE IF NOT EXISTS 'SPLIT_VIEW' AFTER 'RECORD_PAGE'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "core"."objectMetadata" SET "openRecordIn" = 'USER_CHOICE' WHERE "openRecordIn" = 'SPLIT_VIEW'`,
    );
    await queryRunner.query(
      `CREATE TYPE "core"."objectMetadata_openrecordin_enum_old" AS ENUM('SIDE_PANEL', 'RECORD_PAGE', 'USER_CHOICE')`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."objectMetadata" ALTER COLUMN "openRecordIn" DROP DEFAULT',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."objectMetadata" ALTER COLUMN "openRecordIn" TYPE "core"."objectMetadata_openrecordin_enum_old" USING "openRecordIn"::"text"::"core"."objectMetadata_openrecordin_enum_old"',
    );
    await queryRunner.query(
      `ALTER TABLE "core"."objectMetadata" ALTER COLUMN "openRecordIn" SET DEFAULT 'USER_CHOICE'`,
    );
    await queryRunner.query(
      'DROP TYPE "core"."objectMetadata_openrecordin_enum"',
    );
    await queryRunner.query(
      'ALTER TYPE "core"."objectMetadata_openrecordin_enum_old" RENAME TO "objectMetadata_openrecordin_enum"',
    );
  }
}
