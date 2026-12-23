import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.75.0', 1798032859952)
export class CreateBillingApplicationTrialTableFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const billingCustomerTables = await queryRunner.query(
      `SELECT 1 FROM pg_tables WHERE schemaname = 'core' AND tablename = 'billingCustomer'`,
    );

    if (billingCustomerTables.length === 0) {
      return;
    }

    await queryRunner.query('CREATE TABLE "core"."billingApplicationTrial" ("workspaceId" uuid NOT NULL, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "applicationUniversalIdentifier" uuid NOT NULL, "applicationPriceUniversalIdentifier" uuid NOT NULL, "endsAt" TIMESTAMP WITH TIME ZONE NOT NULL, "convertedAt" TIMESTAMP WITH TIME ZONE, "lastChargeDeclinedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_29e539ee07883dab81c201fa314" PRIMARY KEY ("id"))');
    await queryRunner.query('CREATE INDEX "IDX_BILLING_APPLICATION_TRIAL_ENDS_AT_NOT_CONVERTED" ON "core"."billingApplicationTrial" ("endsAt") WHERE "convertedAt" IS NULL');
    await queryRunner.query('CREATE UNIQUE INDEX "IDX_BILLING_APPLICATION_TRIAL_WORKSPACE_ID_APPLICATION_PRICE_UNIQUE" ON "core"."billingApplicationTrial" ("workspaceId", "applicationUniversalIdentifier", "applicationPriceUniversalIdentifier") ');
    await queryRunner.query('ALTER TABLE "core"."billingApplicationTrial" ADD CONSTRAINT "FK_c4e49157cee0eadd0438e2c198a" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "core"."billingApplicationTrial"');
  }
}
