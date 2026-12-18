import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.74.0', 1797582511374)
export class AddApplicationProtectedVariableKeyValuePairTypeFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."keyValuePair_type_enum" ADD VALUE IF NOT EXISTS 'APPLICATION_PROTECTED_VARIABLE'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "core"."keyValuePair" WHERE "type" = 'APPLICATION_PROTECTED_VARIABLE'`,
    );
    await queryRunner.query(
      `CREATE TYPE "core"."keyValuePair_type_enum_old" AS ENUM('APPLICATION_VARIABLE', 'CONFIG_VARIABLE', 'FEATURE_FLAG', 'USER_VARIABLE')`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."keyValuePair" ALTER COLUMN "type" DROP DEFAULT',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."keyValuePair" ALTER COLUMN "type" TYPE "core"."keyValuePair_type_enum_old" USING "type"::"text"::"core"."keyValuePair_type_enum_old"',
    );
    await queryRunner.query(
      `ALTER TABLE "core"."keyValuePair" ALTER COLUMN "type" SET DEFAULT 'USER_VARIABLE'`,
    );
    await queryRunner.query('DROP TYPE "core"."keyValuePair_type_enum"');
    await queryRunner.query(
      'ALTER TYPE "core"."keyValuePair_type_enum_old" RENAME TO "keyValuePair_type_enum"',
    );
  }
}
