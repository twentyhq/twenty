import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.66.0', 1796036542205)
export class AddIsBetweenFilterOperandFastInstanceCommand
  implements FastInstanceCommand
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."viewFilter_operand_enum" ADD VALUE IF NOT EXISTS 'IS_BETWEEN' AFTER 'IS_AFTER'`,
    );
    await queryRunner.query(
      `ALTER TYPE "core"."rowLevelPermissionPredicate_operand_enum" ADD VALUE IF NOT EXISTS 'IS_BETWEEN' AFTER 'IS_AFTER'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // No predicate is rewritten or dropped: either would widen access, so the cast below fails while one still uses IS_BETWEEN
    await queryRunner.query(
      "CREATE TYPE \"core\".\"rowLevelPermissionPredicate_operand_enum_old\" AS ENUM('IS', 'IS_NOT_NULL', 'IS_NOT', 'LESS_THAN_OR_EQUAL', 'GREATER_THAN_OR_EQUAL', 'IS_BEFORE', 'IS_AFTER', 'CONTAINS', 'DOES_NOT_CONTAIN', 'IS_EMPTY', 'IS_NOT_EMPTY', 'IS_RELATIVE', 'IS_IN_PAST', 'IS_IN_FUTURE', 'IS_TODAY', 'VECTOR_SEARCH')",
    );
    await queryRunner.query(
      'ALTER TABLE "core"."rowLevelPermissionPredicate" ALTER COLUMN "operand" DROP DEFAULT',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."rowLevelPermissionPredicate" ALTER COLUMN "operand" TYPE "core"."rowLevelPermissionPredicate_operand_enum_old" USING "operand"::"text"::"core"."rowLevelPermissionPredicate_operand_enum_old"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."rowLevelPermissionPredicate" ALTER COLUMN "operand" SET DEFAULT \'CONTAINS\'',
    );
    await queryRunner.query(
      'DROP TYPE "core"."rowLevelPermissionPredicate_operand_enum"',
    );
    await queryRunner.query(
      'ALTER TYPE "core"."rowLevelPermissionPredicate_operand_enum_old" RENAME TO "rowLevelPermissionPredicate_operand_enum"',
    );

    await queryRunner.query(
      `DELETE FROM "core"."viewFilter" WHERE "operand" = 'IS_BETWEEN'`,
    );
    await queryRunner.query(
      "CREATE TYPE \"core\".\"viewFilter_operand_enum_old\" AS ENUM('IS', 'IS_NOT_NULL', 'IS_NOT', 'LESS_THAN_OR_EQUAL', 'GREATER_THAN_OR_EQUAL', 'IS_BEFORE', 'IS_AFTER', 'CONTAINS', 'DOES_NOT_CONTAIN', 'IS_EMPTY', 'IS_NOT_EMPTY', 'IS_RELATIVE', 'IS_IN_PAST', 'IS_IN_FUTURE', 'IS_TODAY', 'VECTOR_SEARCH')",
    );
    await queryRunner.query(
      'ALTER TABLE "core"."viewFilter" ALTER COLUMN "operand" DROP DEFAULT',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."viewFilter" ALTER COLUMN "operand" TYPE "core"."viewFilter_operand_enum_old" USING "operand"::"text"::"core"."viewFilter_operand_enum_old"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."viewFilter" ALTER COLUMN "operand" SET DEFAULT \'CONTAINS\'',
    );
    await queryRunner.query('DROP TYPE "core"."viewFilter_operand_enum"');
    await queryRunner.query(
      'ALTER TYPE "core"."viewFilter_operand_enum_old" RENAME TO "viewFilter_operand_enum"',
    );
  }
}
