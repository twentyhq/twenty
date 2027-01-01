/* @license Enterprise */

import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';

import { isDefined } from 'twenty-shared/utils';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { NO_BILLING_SUBSCRIPTION } from 'src/engine/core-modules/billing/constants/no-billing-subscription.constant';
import { BillingCustomerEntity } from 'src/engine/core-modules/billing/entities/billing-customer.entity';
import { BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { type BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { type UserCreditsFallback } from 'src/engine/core-modules/billing/enums/billing-user-credits-fallback.enum';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { BillingProductService } from 'src/engine/core-modules/billing/services/billing-product.service';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { isFirstPaymentPending } from 'src/engine/core-modules/billing/utils/is-first-payment-pending.util';
import { isSendInvoiceSubscription } from 'src/engine/core-modules/billing/utils/is-send-invoice-subscription.util';
import { StripeCustomerService } from 'src/engine/core-modules/billing/stripe/services/stripe-customer.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
@Injectable()
export class BillingService {
  protected readonly logger = new Logger(BillingService.name);
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly billingSubscriptionService: BillingSubscriptionService,
    private readonly billingProductService: BillingProductService,
    private readonly stripeCustomerService: StripeCustomerService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectWorkspaceScopedRepository(BillingSubscriptionEntity)
    private readonly billingSubscriptionRepository: WorkspaceScopedRepository<BillingSubscriptionEntity>,
    @InjectWorkspaceScopedRepository(BillingCustomerEntity)
    private readonly billingCustomerRepository: WorkspaceScopedRepository<BillingCustomerEntity>,
  ) {}

  isBillingEnabled() {
    return this.twentyConfigService.get('IS_BILLING_ENABLED');
  }

  async ensureBillingCustomer({
    userEmail,
    workspaceId,
    workspaceDisplayName,
    affiliatePartnerName,
  }: {
    userEmail: string;
    workspaceId: string;
    workspaceDisplayName: string | undefined;
    affiliatePartnerName?: string;
  }): Promise<void> {
    const existingBillingCustomer =
      await this.billingCustomerRepository.findOne(workspaceId, { where: {} });

    if (isDefined(existingBillingCustomer)) {
      return;
    }

    const isPartnerEligible =
      isNonEmptyString(affiliatePartnerName) &&
      !(await this.stripeCustomerService.isPreviousCustomer({
        email: userEmail,
      }));

    if (isNonEmptyString(affiliatePartnerName) && !isPartnerEligible) {
      this.logger.log(
        `Partner code ${affiliatePartnerName} dropped for workspace ${workspaceId}: previous customer`,
      );
    }

    await this.stripeCustomerService.createStripeCustomer({
      userEmail,
      workspaceId,
      customerName: workspaceDisplayName,
      affiliatePartnerName: isPartnerEligible
        ? affiliatePartnerName
        : undefined,
    });
  }

  async updateUserCreditsFallbackOrThrow({
    workspaceId,
    userCreditsFallback,
  }: {
    workspaceId: string;
    userCreditsFallback: UserCreditsFallback;
  }): Promise<BillingCustomerEntity> {
    const { affected } = await this.billingCustomerRepository.update(
      workspaceId,
      {},
      { userCreditsFallback },
    );

    if (affected === 0) {
      throw new BillingException(
        `No billing customer found for workspace ${workspaceId}`,
        BillingExceptionCode.BILLING_CUSTOMER_NOT_FOUND,
      );
    }

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'currentBillingSubscription',
    ]);

    return this.billingCustomerRepository.findOneOrFail(workspaceId, {
      where: {},
    });
  }

  async hasWorkspaceAnySubscription(workspaceId: string) {
    const isBillingEnabled = this.isBillingEnabled();

    if (!isBillingEnabled) {
      return true;
    }

    const subscription = await this.billingSubscriptionRepository.findOne(
      workspaceId,
      { where: {} },
    );

    return isDefined(subscription);
  }

  async hasEntitlement(
    workspaceId: string,
    entitlementKey: BillingEntitlementKey,
  ) {
    const isBillingEnabled = this.isBillingEnabled();

    if (!isBillingEnabled) {
      return true;
    }

    return this.billingSubscriptionService.getWorkspaceEntitlementByKey(
      workspaceId,
      entitlementKey,
    );
  }

  async isPayingCustomer(workspaceId: string) {
    const isBillingEnabled = this.isBillingEnabled();

    if (!isBillingEnabled) {
      return true;
    }

    const { currentBillingSubscription } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'currentBillingSubscription',
      ]);

    return (
      currentBillingSubscription !== NO_BILLING_SUBSCRIPTION &&
      currentBillingSubscription.status === SubscriptionStatus.Active
    );
  }

  async isMissingPaymentMethodBeforeFirstPayment(
    workspaceId: string,
  ): Promise<boolean> {
    if (!this.isBillingEnabled()) {
      return false;
    }

    const { currentBillingSubscription } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'currentBillingSubscription',
      ]);

    if (
      currentBillingSubscription === NO_BILLING_SUBSCRIPTION ||
      isSendInvoiceSubscription(currentBillingSubscription) ||
      !isFirstPaymentPending({
        ...currentBillingSubscription,
        nowMs: Date.now(),
      })
    ) {
      return false;
    }

    return !(await this.hasPaymentMethod(workspaceId));
  }

  // Read from the database: adding a card does not invalidate the cached subscription
  private async hasPaymentMethod(workspaceId: string): Promise<boolean> {
    const billingCustomer = await this.billingCustomerRepository.findOne(
      workspaceId,
      { where: {} },
    );

    if (!isDefined(billingCustomer)) {
      return false;
    }

    if (isDefined(billingCustomer.hasPaymentMethod)) {
      return billingCustomer.hasPaymentMethod;
    }

    const { stripeCustomerId } = billingCustomer;
    const hasPaymentMethod =
      await this.stripeCustomerService.hasPaymentMethod(stripeCustomerId);

    await this.billingCustomerRepository.update(
      workspaceId,
      { stripeCustomerId },
      { hasPaymentMethod },
    );

    return hasPaymentMethod;
  }

  async isSubscriptionIncompleteOnboardingStatus(workspaceId: string) {
    const hasAnySubscription =
      await this.hasWorkspaceAnySubscription(workspaceId);

    return !hasAnySubscription;
  }
}
