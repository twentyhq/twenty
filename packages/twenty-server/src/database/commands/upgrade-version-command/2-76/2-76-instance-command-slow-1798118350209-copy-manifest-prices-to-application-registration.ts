import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798118350209, { type: 'slow' })
export class CopyManifestPricesToApplicationRegistrationSlowInstanceCommand
  implements SlowInstanceCommand
{
  // Until 2.76 a registration was billed from its manifest unless its owner had the pricing flag on:
  // stored prices of the others may be stale. A manifest cannot grant free units.
  async runDataMigration(dataSource: DataSource): Promise<void> {
    await dataSource.query(
      `UPDATE "core"."applicationRegistration" registration
       SET "billingPrices" = CASE
         WHEN jsonb_typeof(registration."manifest" #> '{application,billing,prices}') = 'array'
         THEN (
           SELECT COALESCE(jsonb_agg(price.value - 'freeQuantity' ORDER BY price.position), '[]'::jsonb)
           FROM jsonb_array_elements(registration."manifest" #> '{application,billing,prices}')
             WITH ORDINALITY AS price(value, position)
         )
         ELSE '[]'::jsonb
       END
       WHERE registration."manifest" IS NOT NULL
         AND NOT EXISTS (
           SELECT 1 FROM "core"."featureFlag" "featureFlag"
           WHERE "featureFlag"."workspaceId" = registration."ownerWorkspaceId"
             AND "featureFlag"."key" = 'IS_APPLICATION_REGISTRATION_PRICING_ENABLED'
             AND "featureFlag"."value" = true
         )`,
    );
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    return;
  }
}
