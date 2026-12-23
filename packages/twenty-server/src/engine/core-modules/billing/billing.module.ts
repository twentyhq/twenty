/* @license Enterprise */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ClickHouseModule } from 'src/database/clickhouse/clickhouse.module';
import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { BillingArrangementModule } from 'src/engine/core-modules/billing/billing-arrangement.module';
import { BillingGaugeService } from 'src/engine/core-modules/billing/billing-gauge.service';
import { BillingCustomerResolver } from 'src/engine/core-modules/billing/billing-customer.resolver';
import { DomainServerConfigModule } from 'src/engine/core-modules/domain/domain-server-config/domain-server-config.module';
import { BillingSubscriptionItemResolver } from 'src/engine/core-modules/billing/billing-subscription-item.resolver';
import { BillingResolver } from 'src/engine/core-modules/billing/billing.resolver';
import { BillingSyncCustomerDataCommand } from 'src/engine/core-modules/billing/commands/billing-sync-customer-data.command';
import { BillingSyncPlansDataCommand } from 'src/engine/core-modules/billing/commands/billing-sync-plans-data.command';
import { BillingUpdateSubscriptionPriceCommand } from 'src/engine/core-modules/billing/commands/billing-update-subscription-price.command';
import { BillingArrangementEntity } from 'src/engine/core-modules/billing/entities/billing-arrangement.entity';
import { BillingCreditGrantEntity } from 'src/engine/core-modules/billing/entities/billing-credit-grant.entity';
import { BillingCustomerEntity } from 'src/engine/core-modules/billing/entities/billing-customer.entity';
import { BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';
import { BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { BillingRestApiExceptionFilter } from 'src/engine/core-modules/billing/filters/billing-api-exception.filter';
import { ApplicationRegistrationBillingModule } from 'src/engine/core-modules/application/application-registration-billing/application-registration-billing.module';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { BillingApplicationSyncService } from 'src/engine/core-modules/billing/services/billing-application-sync.service';
import { BillingApplicationListener } from 'src/engine/core-modules/billing/listeners/billing-application.listener';
import { BillingWorkspaceMemberListener } from 'src/engine/core-modules/billing/listeners/billing-workspace-member.listener';
import { BillingApplicationProductService } from 'src/engine/core-modules/billing/services/billing-application-product.service';
import { BillingApplicationSubscriptionService } from 'src/engine/core-modules/billing/services/billing-application-subscription.service';
import { BillingCreditAllowanceService } from 'src/engine/core-modules/billing/services/billing-credit-allowance.service';
import { BillingCreditGrantService } from 'src/engine/core-modules/billing/services/billing-credit-grant.service';
import { BillingCreditRolloverService } from 'src/engine/core-modules/billing/services/billing-credit-rollover.service';
import { BillingCreditService } from 'src/engine/core-modules/billing/services/billing-credit.service';
import { BillingTrialExtensionService } from 'src/engine/core-modules/billing/services/billing-trial-extension.service';
import { BillingWorkspaceCreditAllowanceService } from 'src/engine/core-modules/billing/services/billing-workspace-credit-allowance.service';
import { BillingCreditOneTimeTopUpService } from 'src/engine/core-modules/billing/services/billing-credit-one-time-top-up.service';
import { BillingSeatService } from 'src/engine/core-modules/billing/services/billing-seat.service';
import { BillingPlanApplicationPriceService } from 'src/engine/core-modules/billing/services/billing-plan-application-price.service';
import { BillingPlanService } from 'src/engine/core-modules/billing/services/billing-plan.service';
import { BillingPortalWorkspaceService } from 'src/engine/core-modules/billing/services/billing-portal.workspace-service';
import { BillingPriceService } from 'src/engine/core-modules/billing/services/billing-price.service';
import { BillingProductService } from 'src/engine/core-modules/billing/services/billing-product.service';
import { BillingSubscriptionItemService } from 'src/engine/core-modules/billing/services/billing-subscription-item.service';
import { BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { BillingUsageService } from 'src/engine/core-modules/billing/services/billing-usage.service';
import { BillingService } from 'src/engine/core-modules/billing/services/billing.service';
import { ResourceCreditService } from 'src/engine/core-modules/billing/services/resource-credit.service';
import { WorkspaceCurrentBillingSubscriptionCacheService } from 'src/engine/core-modules/billing/services/workspace-current-billing-subscription-cache.service';
import { StripeModule } from 'src/engine/core-modules/billing/stripe/stripe.module';
import { BillingPartnerCodeService } from 'src/engine/core-modules/billing/services/billing-partner-code.service';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { EnterpriseModule } from 'src/engine/core-modules/enterprise/enterprise.module';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { UsageAnalyticsModule } from 'src/engine/core-modules/usage/usage-analytics.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    ApplicationRegistrationBillingModule,
    BillingArrangementModule,
    CacheLockModule,
    ClickHouseModule,
    CoreEntityCacheModule,
    DomainServerConfigModule,
    StripeModule,
    PermissionsModule,
    WorkspaceCacheModule,
    WorkspaceDomainsModule,
    TypeOrmModule.forFeature([
      BillingSubscriptionEntity,
      BillingSubscriptionItemEntity,
      BillingCustomerEntity,
      BillingProductEntity,
      BillingPriceEntity,
      BillingCreditGrantEntity,
      BillingArrangementEntity,
      WorkspaceEntity,
      UserWorkspaceEntity,
      ConnectedAccountEntity,
      ApplicationEntity,
      ApplicationRegistrationEntity,
    ]),
    MetricsModule,
    EnterpriseModule,
    UsageAnalyticsModule,
    WorkspaceIteratorModule,
  ],
  providers: [
    BillingSubscriptionService,
    BillingSubscriptionUpdateService,
    BillingSubscriptionItemService,
    BillingPortalWorkspaceService,
    BillingProductService,
    BillingResolver,
    BillingCustomerResolver,
    BillingSubscriptionItemResolver,
    BillingPlanService,
    BillingPlanApplicationPriceService,
    BillingWorkspaceMemberListener,
    BillingService,
    BillingPartnerCodeService,
    BillingRestApiExceptionFilter,
    BillingSyncCustomerDataCommand,
    BillingUpdateSubscriptionPriceCommand,
    BillingSyncPlansDataCommand,
    BillingUsageService,
    BillingCreditAllowanceService,
    BillingPriceService,
    BillingCreditRolloverService,
    BillingCreditGrantService,
    BillingCreditService,
    BillingCreditOneTimeTopUpService,
    BillingSeatService,
    ResourceCreditService,
    BillingGaugeService,
    WorkspaceCurrentBillingSubscriptionCacheService,
    BillingWorkspaceCreditAllowanceService,
    BillingTrialExtensionService,
    BillingApplicationProductService,
    BillingApplicationSubscriptionService,
    BillingApplicationSyncService,
    BillingApplicationListener,
    provideWorkspaceScopedRepository(ApplicationEntity),
    provideWorkspaceScopedRepository(BillingArrangementEntity),
    provideWorkspaceScopedRepository(BillingCreditGrantEntity),
    provideWorkspaceScopedRepository(BillingCustomerEntity),
    provideWorkspaceScopedRepository(BillingSubscriptionEntity),
  ],
  exports: [
    BillingPortalWorkspaceService,
    BillingSubscriptionService,
    BillingCreditAllowanceService,
    BillingSubscriptionUpdateService,
    BillingService,
    BillingUsageService,
    BillingCreditRolloverService,
    BillingCreditGrantService,
    BillingCreditService,
    BillingCreditOneTimeTopUpService,
    BillingSeatService,
    ResourceCreditService,
    BillingWorkspaceCreditAllowanceService,
    BillingTrialExtensionService,
    BillingApplicationProductService,
    BillingApplicationSubscriptionService,
    BillingApplicationSyncService,
  ],
})
export class BillingModule {}
