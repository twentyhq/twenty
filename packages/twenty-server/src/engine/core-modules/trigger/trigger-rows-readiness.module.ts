import { Module } from '@nestjs/common';

import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { UpgradeStatusModule } from 'src/engine/core-modules/upgrade/upgrade-status.module';

@Module({
  imports: [UpgradeStatusModule],
  providers: [TriggerRowsReadinessService],
  exports: [TriggerRowsReadinessService],
})
export class TriggerRowsReadinessModule {}
