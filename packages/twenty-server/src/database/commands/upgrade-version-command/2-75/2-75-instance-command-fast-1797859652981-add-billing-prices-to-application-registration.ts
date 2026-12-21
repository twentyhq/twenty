import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.75.0', 1797859652981)
export class AddBillingPricesToApplicationRegistrationFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."applicationRegistration" ADD "billingPrices" jsonb',
    );
    await queryRunner.query(
      `UPDATE "core"."applicationRegistration"
       SET "billingPrices" = COALESCE(
         NULLIF("manifest" #> '{application,billing,prices}', 'null'::jsonb),
         '[]'::jsonb
       )
       WHERE "manifest" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."applicationRegistration" DROP COLUMN "billingPrices"',
    );
  }
}
