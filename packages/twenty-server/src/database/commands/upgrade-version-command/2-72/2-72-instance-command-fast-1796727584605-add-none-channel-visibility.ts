import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.72.0', 1796727584605)
export class AddNoneChannelVisibilityFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."messageChannel_visibility_enum" ADD VALUE IF NOT EXISTS 'NONE' BEFORE 'METADATA'`,
    );
    await queryRunner.query(
      `ALTER TYPE "core"."calendarChannel_visibility_enum" ADD VALUE IF NOT EXISTS 'NONE' BEFORE 'METADATA'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "core"."messageChannel_visibility_enum_old" AS ENUM('METADATA', 'SUBJECT', 'SHARE_EVERYTHING')`,
    );
    await queryRunner.query(
      `ALTER TABLE "core"."messageChannel" ALTER COLUMN "visibility" TYPE "core"."messageChannel_visibility_enum_old" USING (CASE WHEN "visibility"::"text" = 'NONE' THEN 'METADATA' ELSE "visibility"::"text" END)::"core"."messageChannel_visibility_enum_old"`,
    );
    await queryRunner.query(
      'DROP TYPE "core"."messageChannel_visibility_enum"',
    );
    await queryRunner.query(
      'ALTER TYPE "core"."messageChannel_visibility_enum_old" RENAME TO "messageChannel_visibility_enum"',
    );
    await queryRunner.query(
      `CREATE TYPE "core"."calendarChannel_visibility_enum_old" AS ENUM('METADATA', 'SHARE_EVERYTHING')`,
    );
    await queryRunner.query(
      `ALTER TABLE "core"."calendarChannel" ALTER COLUMN "visibility" TYPE "core"."calendarChannel_visibility_enum_old" USING (CASE WHEN "visibility"::"text" = 'NONE' THEN 'METADATA' ELSE "visibility"::"text" END)::"core"."calendarChannel_visibility_enum_old"`,
    );
    await queryRunner.query(
      'DROP TYPE "core"."calendarChannel_visibility_enum"',
    );
    await queryRunner.query(
      'ALTER TYPE "core"."calendarChannel_visibility_enum_old" RENAME TO "calendarChannel_visibility_enum"',
    );
  }
}
