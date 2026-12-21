import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.75.0', 1797859652981)
export class AddApplicationBillingColumnsFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."applicationRegistration" ADD "billingPrices" jsonb',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."applicationRegistration" ADD "billingOperationAmounts" jsonb',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."application" ADD "acceptedBillingOperationAmounts" jsonb',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."application" DROP COLUMN "acceptedBillingOperationAmounts"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."applicationRegistration" DROP COLUMN "billingOperationAmounts"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."applicationRegistration" DROP COLUMN "billingPrices"',
    );
  }
}
