import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { type Repository } from 'typeorm';

import type Stripe from 'stripe';

import { EventLogEmitterService } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.service';
import { PAYMENT_RECEIVED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/billing/payment-received';
import { getCustomerIdFromInvoice } from 'src/engine/core-modules/billing-webhook/utils/get-customer-id-from-invoice.util';
import { getSubscriptionIdFromInvoice } from 'src/engine/core-modules/billing-webhook/utils/get-subscription-id-from-invoice.util';
import { isInvoiceRetriesExhausted } from 'src/engine/core-modules/billing-webhook/utils/is-invoice-retries-exhausted.util';
import { BillingWebhookSubscriptionService } from 'src/engine/core-modules/billing-webhook/services/billing-webhook-subscription.service';
import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { UPDATE_SUBSCRIPTION_QUANTITY_JOB_RETRY_OPTIONS } from 'src/engine/core-modules/billing/constants/update-subscription-quantity-job-retry-options.constant';
import { BillingCustomerEntity } from 'src/engine/core-modules/billing/entities/billing-customer.entity';
import { BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { BillingWebhookEvent } from 'src/engine/core-modules/billing/enums/billing-webhook-events.enum';
import {
  UpdateSubscriptionQuantityJob,
  type UpdateSubscriptionQuantityJobData,
} from 'src/engine/core-modules/billing/jobs/update-subscription-quantity.job';
import { BillingCreditGrantService } from 'src/engine/core-modules/billing/services/billing-credit-grant.service';
import { BillingCreditRolloverService } from 'src/engine/core-modules/billing/services/billing-credit-rollover.service';
import { BillingCreditOneTimeTopUpService } from 'src/engine/core-modules/billing/services/billing-credit-one-time-top-up.service';
import { BillingSeatService } from 'src/engine/core-modules/billing/services/billing-seat.service';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { BillingUsageService } from 'src/engine/core-modules/billing/services/billing-usage.service';
import { BillingWorkspaceCreditAllowanceService } from 'src/engine/core-modules/billing/services/billing-workspace-credit-allowance.service';
import { ResourceCreditService } from 'src/engine/core-modules/billing/services/resource-credit.service';
import { StripeInvoiceService } from 'src/engine/core-modules/billing/stripe/services/stripe-invoice.service';
import { computeRolloverClosingAllowances } from 'src/engine/core-modules/billing/utils/compute-rollover-closing-allowances.util';
import { deriveBillingPeriodTransition } from 'src/engine/core-modules/billing/utils/derive-billing-period-transition.util';
import { findActiveWorkspaceCreditAllowanceMicro } from 'src/engine/core-modules/billing/utils/find-active-workspace-credit-allowance-micro.util';
import { isCreditTopUpInvoice } from 'src/engine/core-modules/billing/utils/is-credit-top-up-invoice.util';
import { getRenewalDate } from 'src/engine/core-modules/billing/utils/get-renewal-date.util';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

const SUBSCRIPTION_CYCLE_BILLING_REASON = 'subscription_cycle';

@Injectable()
export class BillingWebhookInvoiceService {
  protected readonly logger = new Logger(BillingWebhookInvoiceService.name);

  constructor(
    // Stripe webhook: workspace discovered from BillingCustomer by stripeCustomerId.
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(BillingCustomerEntity)
    private readonly billingCustomerRepository: Repository<BillingCustomerEntity>,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly billingSubscriptionService: BillingSubscriptionService,
    private readonly billingCreditGrantService: BillingCreditGrantService,
    private readonly billingCreditRolloverService: BillingCreditRolloverService,
    private readonly billingCreditOneTimeTopUpService: BillingCreditOneTimeTopUpService,
    private readonly billingUsageService: BillingUsageService,
    private readonly billingWorkspaceCreditAllowanceService: BillingWorkspaceCreditAllowanceService,
    private readonly resourceCreditService: ResourceCreditService,
    private readonly stripeInvoiceService: StripeInvoiceService,
    private readonly eventLogEmitterService: EventLogEmitterService,
    private readonly billingSeatService: BillingSeatService,
    private readonly billingWebhookSubscriptionService: BillingWebhookSubscriptionService,
    @InjectMessageQueue(MessageQueue.billingQueue)
    private readonly billingMessageQueueService: MessageQueueService,
  ) {}

  async processStripeEvent(
    event:
      | Stripe.InvoicePaidEvent
      | Stripe.InvoiceFinalizedEvent
      | Stripe.InvoicePaymentFailedEvent,
  ) {
    if (event.type === BillingWebhookEvent.INVOICE_PAID) {
      return this.processInvoicePaid(
        event.data as Stripe.InvoicePaidEvent.Data,
        event.id,
      );
    }

    if (event.type === BillingWebhookEvent.INVOICE_PAYMENT_FAILED) {
      return this.processInvoicePaymentFailed(
        event.data as Stripe.InvoicePaymentFailedEvent.Data,
        event.id,
      );
    }

    if (event.type === BillingWebhookEvent.INVOICE_FINALIZED) {
      return this.processInvoiceFinalized(
        event.data as Stripe.InvoiceFinalizedEvent.Data,
      );
    }
  }

  private async processInvoiceFinalized(
    data: Stripe.InvoiceFinalizedEvent.Data,
  ) {
    const {
      billing_reason: billingReason,
      created: invoiceCreatedAtInSeconds,
    } = data.object;

    const stripeSubscriptionId = getSubscriptionIdFromInvoice(data.object);
    const stripeCustomerId = getCustomerIdFromInvoice(data.object);

    if (
      !isDefined(stripeSubscriptionId) ||
      billingReason !== SUBSCRIPTION_CYCLE_BILLING_REASON
    ) {
      return;
    }

    if (!isDefined(stripeCustomerId)) {
      return;
    }

    const subscription =
      await this.billingSubscriptionService.getCurrentBillingSubscription({
        stripeCustomerId,
      });

    if (!isDefined(subscription)) {
      return;
    }

    const renewalDate = getRenewalDate({
      invoiceCreatedAt: new Date(invoiceCreatedAtInSeconds * 1000),
      subscriptionCurrentPeriodStart: subscription.currentPeriodStart,
      subscriptionCurrentPeriodEnd: subscription.currentPeriodEnd,
    });

    await this.processRollover({ subscription, boundary: renewalDate });

    await this.enqueueSeatSyncForSeatArrangements({
      workspaceId: subscription.workspaceId,
      renewalDate,
    });
  }

  private async enqueueSeatSyncForSeatArrangements({
    workspaceId,
    renewalDate,
  }: {
    workspaceId: string;
    renewalDate: Date;
  }) {
    const seatArrangements =
      await this.billingSeatService.findSeatArrangements(workspaceId);

    if (seatArrangements.length === 0) {
      return;
    }

    await this.billingMessageQueueService.add<UpdateSubscriptionQuantityJobData>(
      UpdateSubscriptionQuantityJob.name,
      { workspaceId, renewalDateMs: renewalDate.getTime() },
      {
        ...UPDATE_SUBSCRIPTION_QUANTITY_JOB_RETRY_OPTIONS,
        workspaceId,
        isWorkspaceJob: true,
      },
    );
  }

  private async processRollover({
    subscription,
    boundary,
  }: {
    subscription: BillingSubscriptionEntity;
    boundary: Date;
  }): Promise<void> {
    const workspaceExists = await this.workspaceRepository.exists({
      where: { id: subscription.workspaceId },
      withDeleted: true,
    });

    if (!workspaceExists) {
      return;
    }

    // Only needed while subscriptions predating previousPeriodStart transition for the first time
    const ledgerPeriodStart =
      await this.billingCreditGrantService.findPeriodStartBefore({
        workspaceId: subscription.workspaceId,
        boundary,
      });

    const {
      closingPeriodStart,
      closingPeriodEnd,
      closingPeriodInterval,
      nextPeriodStart,
      isFirstPeriodAfterTrial,
    } = deriveBillingPeriodTransition({
      boundary,
      subscriptionCurrentPeriodStart: subscription.currentPeriodStart,
      subscriptionInterval: subscription.interval,
      trialStart: subscription.trialStart,
      trialEnd: subscription.trialEnd,
      subscriptionPreviousPeriodStart: subscription.previousPeriodStart,
      ledgerPeriodStart,
    });

    const [resourceCreditRolloverParameters, workspaceCreditAllowances] =
      await Promise.all([
        this.resourceCreditService.getResourceCreditRolloverParameters({
          workspaceId: subscription.workspaceId,
          subscriptionId: subscription.id,
          boundary,
          interval: closingPeriodInterval,
        }),
        this.billingWorkspaceCreditAllowanceService.findAllWorkspaceCreditAllowances(
          subscription.workspaceId,
        ),
      ]);

    const workspaceCreditAllowanceMicro =
      findActiveWorkspaceCreditAllowanceMicro({
        workspaceCreditAllowances,
        nowMs: closingPeriodEnd.getTime() - 1,
        interval: closingPeriodInterval,
        isTrialing: isFirstPeriodAfterTrial,
      });

    const closingAllowances = computeRolloverClosingAllowances({
      planWorkspaceCredits: resourceCreditRolloverParameters,
      trialAllowanceMicro:
        this.billingUsageService.getTrialResourceUsageCap(subscription),
      isFirstPeriodAfterTrial,
      workspaceCreditAllowanceMicro,
    });

    if (!isDefined(closingAllowances)) {
      this.logger.error(
        `Skipping credit rollover for workspace ${subscription.workspaceId}: subscription ${subscription.id} gives no workspace credits from a credit pack, seats or a workspace credit allowance`,
      );

      return;
    }

    await this.billingCreditRolloverService.processRolloverOnPeriodTransition({
      workspaceId: subscription.workspaceId,
      closingPeriodStart,
      closingPeriodEnd,
      ...closingAllowances,
      nextPeriodStart,
      nextAllowanceMicro:
        resourceCreditRolloverParameters?.workspaceCreditsForPackMicro ?? 0,
    });
  }

  private async processInvoicePaymentFailed(
    data: Stripe.InvoicePaymentFailedEvent.Data,
    eventId: string,
  ) {
    const stripeCustomerId = getCustomerIdFromInvoice(data.object);

    if (
      !isInvoiceRetriesExhausted(data.object) ||
      !isDefined(getSubscriptionIdFromInvoice(data.object)) ||
      !isDefined(stripeCustomerId)
    ) {
      return;
    }

    const billingCustomer = await this.billingCustomerRepository.findOne({
      where: { stripeCustomerId },
    });

    if (!isDefined(billingCustomer)) {
      return;
    }

    await this.billingWebhookSubscriptionService.syncWorkspaceActivation({
      workspaceId: billingCustomer.workspaceId,
      stripeCustomerId,
      eventId,
    });

    return { stripeInvoiceId: data.object.id };
  }

  private async processInvoicePaid(
    data: Stripe.InvoicePaidEvent.Data,
    eventId: string,
  ) {
    if (isCreditTopUpInvoice(data.object)) {
      return this.processCreditTopUpInvoicePaid(data.object);
    }

    const stripeSubscriptionId = getSubscriptionIdFromInvoice(data.object);
    const stripeCustomerId = getCustomerIdFromInvoice(data.object);
    const paidInvoicePeriodEnd = data.object.period_end;

    if (
      !isDefined(stripeSubscriptionId) ||
      !isDefined(stripeCustomerId) ||
      !isDefined(paidInvoicePeriodEnd)
    ) {
      throw new BillingException(
        'Invalid invoice paid event data',
        BillingExceptionCode.BILLING_STRIPE_ERROR,
      );
    }

    // Stripe won't reactivate on a paid past-due invoice while a next-period draft exists
    await this.finalizePastDueDraftInvoicesAfterPaidInvoice(
      stripeSubscriptionId,
      paidInvoicePeriodEnd,
    );

    const billingCustomer = await this.billingCustomerRepository.findOne({
      where: { stripeCustomerId },
    });

    if (isDefined(billingCustomer)) {
      await this.recoverSuspendedWorkspace({ billingCustomer, eventId });

      void this.eventLogEmitterService
        .createContext({ workspaceId: billingCustomer.workspaceId })
        .insertWorkspaceEvent(PAYMENT_RECEIVED_EVENT, {
          amountPaid: data.object.amount_paid,
        });
    }

    return { stripeSubscriptionId };
  }

  private async processCreditTopUpInvoicePaid(invoice: Stripe.Invoice) {
    const workspaceId =
      await this.billingCreditOneTimeTopUpService.grantPurchasedCreditsForPaidInvoice(
        invoice,
      );

    if (isDefined(workspaceId)) {
      void this.eventLogEmitterService
        .createContext({ workspaceId })
        .insertWorkspaceEvent(PAYMENT_RECEIVED_EVENT, {
          amountPaid: invoice.amount_paid,
        });
    }

    return { stripeInvoiceId: invoice.id };
  }

  private async finalizePastDueDraftInvoicesAfterPaidInvoice(
    stripeSubscriptionId: string,
    paidInvoicePeriodEnd: number,
  ): Promise<void> {
    const draftInvoices =
      await this.stripeInvoiceService.listDraftInvoices(stripeSubscriptionId);

    const nowInSeconds = Date.now() / 1000;

    const pastDueDraftInvoices = draftInvoices.filter(
      (invoice) =>
        isDefined(invoice.period_end) &&
        invoice.period_end > paidInvoicePeriodEnd &&
        invoice.period_end < nowInSeconds,
    );

    for (const invoice of pastDueDraftInvoices) {
      try {
        await this.stripeInvoiceService.finalizeInvoice(invoice.id);
      } catch (error) {
        throw new BillingException(
          `Failed to finalize draft invoice ${invoice.id}: ${error.message}`,
          BillingExceptionCode.BILLING_STRIPE_ERROR,
        );
      }
    }
  }

  private async recoverSuspendedWorkspace({
    billingCustomer,
    eventId,
  }: {
    billingCustomer: BillingCustomerEntity;
    eventId: string;
  }): Promise<void> {
    const workspace = await this.workspaceRepository.findOne({
      where: {
        id: billingCustomer.workspaceId,
        activationStatus: WorkspaceActivationStatus.SUSPENDED,
      },
    });

    if (!isDefined(workspace)) {
      return;
    }

    await this.workspaceRepository.update(workspace.id, {
      suspendedAt: new Date(),
    });

    // Paying an overdue invoice of an active subscription emits no subscription event
    await this.billingWebhookSubscriptionService.syncWorkspaceActivation({
      workspaceId: workspace.id,
      stripeCustomerId: billingCustomer.stripeCustomerId,
      eventId,
    });
  }
}
