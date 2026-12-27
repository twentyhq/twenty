import { Module } from '@nestjs/common';

import { ApplicationBillingPriceService } from 'src/engine/core-modules/application/application-billing-price/application-billing-price.service';
import { BillingModule } from 'src/engine/core-modules/billing/billing.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [BillingModule, WorkspaceCacheModule],
  providers: [ApplicationBillingPriceService],
  exports: [ApplicationBillingPriceService],
})
export class ApplicationBillingPriceModule {}
