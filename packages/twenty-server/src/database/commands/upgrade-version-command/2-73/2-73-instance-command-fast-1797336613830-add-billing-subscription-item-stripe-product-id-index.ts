import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.73.0', 1797336613830)
export class AddBillingSubscriptionItemStripeProductIdIndexFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await this.hasBillingSubscriptionItemTable(queryRunner))) {
      return;
    }

    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_BILLING_SUBSCRIPTION_ITEM_STRIPE_PRODUCT_ID" ON "core"."billingSubscriptionItem" ("stripeProductId") ',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS "core"."IDX_BILLING_SUBSCRIPTION_ITEM_STRIPE_PRODUCT_ID"',
    );
  }

  // Billing tables only exist when billing is enabled
  private async hasBillingSubscriptionItemTable(
    queryRunner: QueryRunner,
  ): Promise<boolean> {
    const rows = await queryRunner.query(
      `SELECT 1 FROM pg_tables WHERE schemaname = 'core' AND tablename = 'billingSubscriptionItem'`,
    );

    return rows.length > 0;
  }
}
