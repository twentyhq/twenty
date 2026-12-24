/* @license Enterprise */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  assertIsDefinedOrThrow,
  getDomainFromEmail,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { isNonEmptyString } from '@sniptt/guards';
import { Not, Repository } from 'typeorm';

import type Stripe from 'stripe';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS } from 'src/engine/core-modules/billing/constants/billing-subscription-state-lock-options.constant';
import { MAX_TRIAL_WORKSPACES_PER_USER } from 'src/engine/core-modules/billing/constants/max-trial-workspaces-per-user.constant';
import { BillingCustomerEntity } from 'src/engine/core-modules/billing/entities/billing-customer.entity';
import { BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { BillingApplicationProductService } from 'src/engine/core-modules/billing/services/billing-application-product.service';
import { BillingSeatService } from 'src/engine/core-modules/billing/services/billing-seat.service';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { StripeBillingPortalService } from 'src/engine/core-modules/billing/stripe/services/stripe-billing-portal.service';
import { StripeCheckoutService } from 'src/engine/core-modules/billing/stripe/services/stripe-checkout.service';
import { StripeCustomerService } from 'src/engine/core-modules/billing/stripe/services/stripe-customer.service';
import { type BillingGetPricesPerPlanResult } from 'src/engine/core-modules/billing/types/billing-get-prices-per-plan-result.type';
import { type BillingPortalCheckoutSessionParameters } from 'src/engine/core-modules/billing/types/billing-portal-checkout-session-parameters.type';
import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';
import { buildSubscribedPlanStripeMetadata } from 'src/engine/core-modules/billing/utils/build-subscribed-plan-stripe-metadata.util';
import { type BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';
import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { buildBillableApplicationItems } from 'src/engine/core-modules/billing/utils/build-billable-application-items.util';
import { buildBillingTrialLimitLockKey } from 'src/engine/core-modules/billing/utils/build-billing-trial-limit-lock-key.util';
import { computeBilledSeats } from 'src/engine/core-modules/billing/utils/compute-billed-seats.util';
import { findSellableBaseProductPriceOrThrow } from 'src/engine/core-modules/billing/utils/find-sellable-base-product-price-or-throw.util';
import { isSellableCatalogPrice } from 'src/engine/core-modules/billing/utils/is-sellable-catalog-price.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
@Injectable()
export class BillingPortalWorkspaceService {
  protected readonly logger = new Logger(BillingPortalWorkspaceService.name);
  constructor(
    private readonly stripeCheckoutService: StripeCheckoutService,
    private readonly stripeCustomerService: StripeCustomerService,
    private readonly stripeBillingPortalService: StripeBillingPortalService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly billingSubscriptionService: BillingSubscriptionService,
    private readonly billingSeatService: BillingSeatService,
    private readonly billingApplicationProductService: BillingApplicationProductService,
    @InjectWorkspaceScopedRepository(BillingSubscriptionEntity)
    private readonly billingSubscriptionRepository: WorkspaceScopedRepository<BillingSubscriptionEntity>,
    @InjectWorkspaceScopedRepository(BillingCustomerEntity)
    private readonly billingCustomerRepository: WorkspaceScopedRepository<BillingCustomerEntity>,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly cacheLockService: CacheLockService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async hasReachedTrialLimit({
    userId,
    userEmail,
    workspaceId,
  }: {
    userId: string;
    userEmail: string;
    workspaceId: string;
  }): Promise<boolean> {
    if (this.isTrialLimitExemptEmail(userEmail)) {
      return false;
    }

    const otherTrialWorkspaceCount = await this.userWorkspaceRepository
      .createQueryBuilder('userWorkspace')
      .innerJoin(
        BillingSubscriptionEntity,
        'billingSubscription',
        'billingSubscription.workspaceId = userWorkspace.workspaceId',
      )
      .where('userWorkspace.userId = :userId', { userId })
      .andWhere('userWorkspace.workspaceId != :workspaceId', { workspaceId })
      .andWhere('billingSubscription.status = :trialingStatus', {
        trialingStatus: SubscriptionStatus.Trialing,
      })
      .getCount();

    return otherTrialWorkspaceCount >= MAX_TRIAL_WORKSPACES_PER_USER;
  }

  async withTrialLimitLock<TResult>({
    userId,
    userEmail,
    workspaceId,
    createSubscription,
  }: {
    userId: string;
    userEmail: string;
    workspaceId: string;
    createSubscription: (isTrialLimitReached: boolean) => Promise<TResult>;
  }): Promise<TResult> {
    return await this.cacheLockService.withLock(
      async () =>
        createSubscription(
          await this.hasReachedTrialLimit({ userId, userEmail, workspaceId }),
        ),
      buildBillingTrialLimitLockKey(userId),
      BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS,
    );
  }

  private isTrialLimitExemptEmail(email: string): boolean {
    const domain = getDomainFromEmail(email)?.toLowerCase();

    return (
      isNonEmptyString(domain) &&
      this.twentyConfigService
        .get('BILLING_TRIAL_LIMIT_EXEMPT_EMAIL_DOMAINS')
        .some((exemptDomain) => exemptDomain.toLowerCase() === domain)
    );
  }

  async computeCheckoutSessionURL({
    user,
    workspace,
    billingPricesPerPlan,
    successUrlPath,
    plan,
    requirePaymentMethod,
    isTrialLimitReached,
  }: BillingPortalCheckoutSessionParameters): Promise<string> {
    const {
      successUrl,
      cancelUrl,
      customer,
      stripeSubscriptionLineItems,
      subscribedPlanMetadata,
    } = await this.prepareSubscriptionParameters({
      workspace,
      billingPricesPerPlan,
      successUrlPath,
    });

    const checkoutSession =
      await this.stripeCheckoutService.createCheckoutSession({
        user,
        workspace,
        stripeSubscriptionLineItems,
        successUrl,
        cancelUrl,
        stripeCustomerId: customer?.stripeCustomerId,
        plan,
        subscribedPlanMetadata,
        requirePaymentMethod,
        withTrialPeriod:
          !isTrialLimitReached &&
          this.isCustomerEligibleForTrialPeriod(customer),
      });

    assertIsDefinedOrThrow(
      checkoutSession.url,
      new BillingException(
        'Error: missing checkout.session.url',
        BillingExceptionCode.BILLING_STRIPE_ERROR,
      ),
    );

    return checkoutSession.url;
  }

  async createDirectSubscription({
    user,
    workspace,
    billingPricesPerPlan,
    successUrlPath,
    plan,
    requirePaymentMethod,
    isTrialLimitReached,
  }: BillingPortalCheckoutSessionParameters): Promise<string> {
    const {
      successUrl,
      customer,
      stripeSubscriptionLineItems,
      subscribedPlanMetadata,
    } = await this.prepareSubscriptionParameters({
      workspace,
      billingPricesPerPlan,
      successUrlPath,
    });

    if (
      isNonEmptyArray(customer?.billingSubscriptions) &&
      customer.billingSubscriptions.some(
        (subscription) => subscription.status !== SubscriptionStatus.Canceled,
      )
    ) {
      throw new BillingException(
        'Customer already has a non-canceled billing subscription',
        BillingExceptionCode.BILLING_SUBSCRIPTION_ALREADY_EXISTS,
      );
    }

    const stripeSubscription =
      await this.stripeCheckoutService.createDirectSubscription({
        user,
        workspace,
        stripeSubscriptionLineItems,
        stripeCustomerId: customer?.stripeCustomerId,
        plan,
        subscribedPlanMetadata,
        requirePaymentMethod,
        withTrialPeriod:
          !isTrialLimitReached &&
          this.isCustomerEligibleForTrialPeriod(customer),
        idempotencyKey: `${customer?.billingSubscriptions.length ?? 0}`,
      });

    await this.billingSubscriptionService.syncSubscriptionToDatabase({
      workspaceId: workspace.id,
      stripeSubscriptionId: stripeSubscription.id,
    });

    return successUrl;
  }

  async createSubscriptionPaymentIntent({
    user,
    workspace,
    billingPricesPerPlan,
    plan,
    isTrialLimitReached,
    idempotencyKey,
  }: BillingPortalCheckoutSessionParameters & {
    idempotencyKey: string;
  }): Promise<{
    clientSecret: string;
    paymentIntentType: string;
  }> {
    const { customer, stripeSubscriptionLineItems, subscribedPlanMetadata } =
      await this.prepareSubscriptionParameters({
        workspace,
        billingPricesPerPlan,
      });

    const resumablePaymentIntent =
      await this.findResumableSubscriptionPaymentIntent(customer);

    if (isDefined(resumablePaymentIntent)) {
      return resumablePaymentIntent;
    }

    const stripeSubscription =
      await this.stripeCheckoutService.createSubscriptionWithPaymentMethodCollection(
        {
          user,
          workspace,
          stripeSubscriptionLineItems,
          stripeCustomerId: customer?.stripeCustomerId,
          plan,
          subscribedPlanMetadata,
          withTrialPeriod:
            !isTrialLimitReached &&
            this.isCustomerEligibleForTrialPeriod(customer),
          idempotencyKey,
        },
      );

    await this.billingSubscriptionService.syncSubscriptionToDatabase({
      workspaceId: workspace.id,
      stripeSubscriptionId: stripeSubscription.id,
    });

    const paymentIntent =
      this.extractSubscriptionClientSecret(stripeSubscription);

    return paymentIntent;
  }

  async createPaymentMethodSetupIntent(
    workspace: WorkspaceEntity,
  ): Promise<{ clientSecret: string; paymentIntentType: string }> {
    const subscription = await this.billingSubscriptionRepository.findOne(
      workspace.id,
      {
        where: { status: Not(SubscriptionStatus.Canceled) },
        order: { createdAt: 'DESC' },
      },
    );

    const stripeCustomerId = subscription?.stripeCustomerId;

    if (!isDefined(stripeCustomerId)) {
      throw new BillingException(
        'Error: missing subscription for payment method setup intent',
        BillingExceptionCode.BILLING_SUBSCRIPTION_NOT_FOUND,
      );
    }

    const setupIntent = await this.stripeCustomerService.createSetupIntent({
      stripeCustomerId,
      workspaceId: workspace.id,
    });

    assertIsDefinedOrThrow(
      setupIntent.client_secret,
      new BillingException(
        'Error: missing setupIntent.client_secret',
        BillingExceptionCode.BILLING_STRIPE_ERROR,
      ),
    );

    return {
      clientSecret: setupIntent.client_secret,
      paymentIntentType: 'setup',
    };
  }

  // An incomplete subscription from a failed attempt must not block the trial, or a retry is charged immediately
  private isCustomerEligibleForTrialPeriod(
    customer: BillingCustomerEntity | null,
  ): boolean {
    return (
      !isDefined(customer) ||
      !customer.billingSubscriptions.some(
        (subscription) =>
          subscription.status !== SubscriptionStatus.Incomplete &&
          subscription.status !== SubscriptionStatus.IncompleteExpired,
      )
    );
  }

  private async findResumableSubscriptionPaymentIntent(
    customer: BillingCustomerEntity | null,
  ): Promise<{ clientSecret: string; paymentIntentType: string } | null> {
    const existingSubscription = customer?.billingSubscriptions?.find(
      (subscription) => subscription.status !== SubscriptionStatus.Canceled,
    );

    if (!isDefined(existingSubscription)) {
      return null;
    }

    const stripeSubscription =
      await this.stripeCheckoutService.retrieveSubscriptionForResume(
        existingSubscription.stripeSubscriptionId,
      );

    const paymentIntent = this.findSubscriptionClientSecret(stripeSubscription);

    if (isDefined(paymentIntent)) {
      return paymentIntent;
    }

    if (
      stripeSubscription.status === 'incomplete' ||
      stripeSubscription.status === 'incomplete_expired'
    ) {
      return null;
    }

    throw new BillingException(
      'Customer already has a non-canceled billing subscription',
      BillingExceptionCode.BILLING_SUBSCRIPTION_INVALID,
    );
  }

  private extractSubscriptionClientSecret(subscription: Stripe.Subscription): {
    clientSecret: string;
    paymentIntentType: string;
  } {
    const paymentIntent = this.findSubscriptionClientSecret(subscription);

    if (!isDefined(paymentIntent)) {
      throw new BillingException(
        'Error: missing subscription client secret',
        BillingExceptionCode.BILLING_STRIPE_ERROR,
      );
    }

    return paymentIntent;
  }

  private findSubscriptionClientSecret(subscription: Stripe.Subscription): {
    clientSecret: string;
    paymentIntentType: string;
  } | null {
    const pendingSetupIntent = subscription.pending_setup_intent;

    if (
      isDefined(pendingSetupIntent) &&
      typeof pendingSetupIntent !== 'string' &&
      isDefined(pendingSetupIntent.client_secret)
    ) {
      return {
        clientSecret: pendingSetupIntent.client_secret,
        paymentIntentType: 'setup',
      };
    }

    const latestInvoice = subscription.latest_invoice;
    const confirmationSecret =
      isDefined(latestInvoice) && typeof latestInvoice !== 'string'
        ? latestInvoice.confirmation_secret
        : undefined;

    if (
      isDefined(confirmationSecret) &&
      isDefined(confirmationSecret.client_secret)
    ) {
      return {
        clientSecret: confirmationSecret.client_secret,
        paymentIntentType: 'payment',
      };
    }

    return null;
  }

  private async prepareSubscriptionParameters({
    workspace,
    billingPricesPerPlan,
    successUrlPath,
  }: {
    workspace: WorkspaceEntity;
    billingPricesPerPlan: BillingGetPricesPerPlanResult;
    successUrlPath?: string;
  }) {
    const frontBaseUrl = this.workspaceDomainsService.buildWorkspaceURL({
      workspace,
    });
    const cancelUrl = frontBaseUrl.toString();

    if (successUrlPath) {
      frontBaseUrl.pathname = successUrlPath;
    }
    const successUrl = frontBaseUrl.toString();

    const memberCount = await this.userWorkspaceRepository.countBy({
      workspaceId: workspace.id,
    });

    const quantity = computeBilledSeats({
      memberCount,
      seatArrangements:
        await this.billingSeatService.findActiveSeatArrangements(workspace.id),
    });

    const customer = await this.billingCustomerRepository.findOne(
      workspace.id,
      {
        where: {},
        relations: ['billingSubscriptions'],
      },
    );

    const targetApplicationProducts =
      await this.billingApplicationProductService.findTargetApplicationProducts(
        { workspaceId: workspace.id },
      );

    const defaultBaseProductPrice = findSellableBaseProductPriceOrThrow(
      billingPricesPerPlan.baseProductPrices,
    );

    const baseBillingProduct = defaultBaseProductPrice.billingProduct;

    assertIsDefinedOrThrow(baseBillingProduct);

    const stripeSubscriptionLineItems = this.getStripeSubscriptionLineItems({
      defaultBaseProductPrice,
      baseBillingProduct,
      quantity,
      workspaceMemberCount: isNonEmptyArray(targetApplicationProducts)
        ? await this.billingSeatService.countWorkspaceMembers(workspace.id)
        : 0,
      billingPricesPerPlan,
      targetApplicationProducts,
    });

    return {
      successUrl,
      cancelUrl,
      quantity,
      customer,
      stripeSubscriptionLineItems,
      subscribedPlanMetadata:
        buildSubscribedPlanStripeMetadata(baseBillingProduct),
    };
  }

  async computeBillingPortalSessionUrlOrThrow(
    workspace: WorkspaceEntity,
    returnUrlPath?: string,
    forPaymentMethodUpdate?: boolean,
  ) {
    const lastSubscription = await this.billingSubscriptionRepository.findOne(
      workspace.id,
      {
        where: { status: Not(SubscriptionStatus.Canceled) },
        order: { createdAt: 'DESC' },
      },
    );

    if (!lastSubscription) {
      throw new Error('Error: missing subscription');
    }

    const stripeCustomerId = lastSubscription.stripeCustomerId;

    if (!stripeCustomerId) {
      throw new Error('Error: missing stripeCustomerId');
    }

    const returnUrl = this.buildReturnUrl(workspace, returnUrlPath);

    const session = forPaymentMethodUpdate
      ? await this.stripeBillingPortalService.createBillingPortalSessionForPaymentMethodUpdate(
          stripeCustomerId,
          returnUrl,
        )
      : await this.stripeBillingPortalService.createBillingPortalSession(
          stripeCustomerId,
          returnUrl,
        );

    assertIsDefinedOrThrow(
      session.url,
      new BillingException(
        'Error: missing billingPortal.session.url',
        BillingExceptionCode.BILLING_STRIPE_ERROR,
      ),
    );

    return session.url;
  }

  async computeBillingPortalSessionUrlForPaymentMethodUpdate(
    workspace: WorkspaceEntity,
    stripeCustomerId: string,
    returnUrlPath?: string,
  ) {
    const returnUrl = this.buildReturnUrl(workspace, returnUrlPath);

    const session =
      await this.stripeBillingPortalService.createBillingPortalSessionForPaymentMethodUpdate(
        stripeCustomerId,
        returnUrl,
      );

    assertIsDefinedOrThrow(
      session.url,
      new BillingException(
        'Error: missing billingPortal.session.url',
        BillingExceptionCode.BILLING_STRIPE_ERROR,
      ),
    );

    return session.url;
  }

  private buildReturnUrl(workspace: WorkspaceEntity, returnUrlPath?: string) {
    const frontBaseUrl = this.workspaceDomainsService.buildWorkspaceURL({
      workspace,
    });

    if (!isDefined(returnUrlPath)) {
      return frontBaseUrl.toString();
    }

    const resolvedUrl = new URL(returnUrlPath, frontBaseUrl);

    if (resolvedUrl.origin !== frontBaseUrl.origin) {
      return frontBaseUrl.toString();
    }

    return resolvedUrl.toString();
  }

  private getDefaultResourceCreditPrice(
    billingPricesPerPlan: BillingGetPricesPerPlanResult,
  ) {
    const resourceCreditPrices =
      billingPricesPerPlan.resourceCreditProductPrices.filter(
        isSellableCatalogPrice,
      );

    if (!isDefined(resourceCreditPrices) || resourceCreditPrices.length === 0) {
      throw new BillingException(
        'Missing Default RESOURCE_CREDIT price',
        BillingExceptionCode.BILLING_PRICE_NOT_FOUND,
      );
    }

    return resourceCreditPrices.reduce((lowest, price) => {
      const amount = Number(price.metadata?.credit_amount ?? 0);
      const lowestAmount = Number(lowest.metadata?.credit_amount ?? 0);

      return amount < lowestAmount ? price : lowest;
    });
  }

  private getStripeSubscriptionLineItems({
    defaultBaseProductPrice,
    baseBillingProduct,
    quantity,
    workspaceMemberCount,
    billingPricesPerPlan,
    targetApplicationProducts,
  }: {
    defaultBaseProductPrice: BillingPriceEntity;
    baseBillingProduct: BillingProductEntity;
    quantity: number;
    workspaceMemberCount: number;
    billingPricesPerPlan: BillingGetPricesPerPlanResult;
    targetApplicationProducts: TargetApplicationProduct[];
  }): Stripe.Checkout.SessionCreateParams.LineItem[] {
    const defaultResourceCreditPrice =
      this.getDefaultResourceCreditPrice(billingPricesPerPlan);

    return [
      {
        price: defaultBaseProductPrice.stripePriceId,
        quantity,
      },
      {
        price: defaultResourceCreditPrice.stripePriceId,
        quantity: 1,
      },
      ...buildBillableApplicationItems({
        targetApplicationProducts,
        workspaceMemberCount,
        subscribedPlanApplicationBilling: null,
        baseBillingProduct,
        interval: defaultBaseProductPrice.interval,
      }).map(({ stripePriceId, quantity }) => ({
        price: stripePriceId,
        quantity,
      })),
    ];
  }
}
