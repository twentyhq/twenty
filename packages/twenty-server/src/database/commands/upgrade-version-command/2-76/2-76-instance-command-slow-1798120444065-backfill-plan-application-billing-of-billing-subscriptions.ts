import { type DataSource, type QueryRunner } from 'typeorm';

import { isCoreTablePresent } from 'src/database/commands/upgrade-version-command/2-40/utils/is-core-table-present.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798120444065, { type: 'slow' })
export class BackfillPlanApplicationBillingOfBillingSubscriptionsSlowInstanceCommand implements SlowInstanceCommand {
  public async runDataMigration(dataSource: DataSource): Promise<void> {
    // The billing tables only exist where billing is enabled
    if (!(await isCoreTablePresent(dataSource, 'billingSubscription'))) {
      return;
    }

    await dataSource.query(
      `UPDATE "core"."billingSubscription" "subscription"
          SET "planApplicationBilling" = jsonb_build_object(
                'planKey', "product"."metadata" ->> 'planKey',
                'metadata', COALESCE(
                  (SELECT jsonb_object_agg("entry"."key", "entry"."value")
                     FROM jsonb_each("product"."metadata") "entry"
                    WHERE "entry"."key" LIKE 'app:%'),
                  '{}'::jsonb
                )
              )
         FROM "core"."billingSubscriptionItem" "item"
         JOIN "core"."billingProduct" "product"
           ON "product"."stripeProductId" = "item"."stripeProductId"
        WHERE "item"."billingSubscriptionId" = "subscription"."id"
          AND "product"."metadata" ->> 'productKey' = 'BASE_PRODUCT'
          AND "product"."metadata" ->> 'planKey' IS NOT NULL
          AND "subscription"."status" <> 'canceled'
          AND "subscription"."planApplicationBilling" IS NULL`,
    );
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {}

  public async down(_queryRunner: QueryRunner): Promise<void> {}
}
