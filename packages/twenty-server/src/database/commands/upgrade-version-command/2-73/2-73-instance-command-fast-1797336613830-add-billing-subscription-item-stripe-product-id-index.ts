import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.73.0', 1797336613830)
export class AddBillingSubscriptionItemStripeProductIdIndexFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE INDEX "IDX_BILLING_SUBSCRIPTION_ITEM_STRIPE_PRODUCT_ID" ON "core"."billingSubscriptionItem" ("stripeProductId") ',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX "core"."IDX_BILLING_SUBSCRIPTION_ITEM_STRIPE_PRODUCT_ID"',
    );
  }
}
