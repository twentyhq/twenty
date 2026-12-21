import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.75.0', 1797874971514)
export class AddIndexFieldExpressionFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TYPE "core"."indexFieldMetadata_expression_enum" AS ENUM(\'LOWER\')',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."indexFieldMetadata" ADD "expression" "core"."indexFieldMetadata_expression_enum"',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."indexFieldMetadata" DROP COLUMN "expression"',
    );
    await queryRunner.query(
      'DROP TYPE "core"."indexFieldMetadata_expression_enum"',
    );
  }
}
