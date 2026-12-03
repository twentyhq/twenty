import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.67.0', 1796215820355)
export class RelaxLogicFunctionRuntimeFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."logicFunction" ALTER COLUMN "runtime" DROP DEFAULT, ALTER COLUMN "runtime" DROP NOT NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'UPDATE "core"."logicFunction" SET "runtime" = \'nodejs26.x\' WHERE "runtime" IS NULL',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."logicFunction" ALTER COLUMN "runtime" SET DEFAULT \'nodejs26.x\', ALTER COLUMN "runtime" SET NOT NULL',
    );
  }
}
