import { type QueryRunner } from 'typeorm';

import { isCoreTablePresent } from 'src/database/commands/upgrade-version-command/2-40/utils/is-core-table-present.util';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798120444064)
export class AddPlanApplicationBillingToBillingSubscriptionFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await isCoreTablePresent(queryRunner, 'billingSubscription'))) {
      return;
    }

    await queryRunner.query(
      'ALTER TABLE "core"."billingSubscription" ADD COLUMN IF NOT EXISTS "planApplicationBilling" jsonb',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!(await isCoreTablePresent(queryRunner, 'billingSubscription'))) {
      return;
    }

    await queryRunner.query(
      'ALTER TABLE "core"."billingSubscription" DROP COLUMN IF EXISTS "planApplicationBilling"',
    );
  }
}
