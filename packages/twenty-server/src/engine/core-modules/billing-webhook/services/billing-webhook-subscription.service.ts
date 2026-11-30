/* @license Enterprise */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import {
  assertUnreachable,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { In, Repository } from 'typeorm';

import type Stripe from 'stripe';

import { isInvoiceRetriesExhausted } from 'src/engine/core-modules/billing-webhook/utils/is-invoice-retries-exhausted.util';
import { getDeletedStripeSubscriptionItemIdsFromStripeSubscriptionEvent } from 'src/engine/core-modules/billing-webhook/utils/get-deleted-stripe-subscription-item-ids-from-stripe-subscription-event.util';
import { transformStripeSubscriptionEventToDatabaseCustomer } from 'src/engine/core-modules/billing-webhook/utils/transform-stripe-subscription-event-to-database-customer.util';
import { transformStripeSubscriptionEventToDatabaseSubscriptionItem } from 'src/engine/core-modules/billing-webhook/utils/transform-stripe-subscription-event-to-database-subscription-item.util';
import { shouldSetPendingInvoiceItemInterval } from 'src/engine/core-modules/billing-webhook/utils/should-set-pending-invoice-item-interval.util';
import { transformStripeSubscriptionEventToDatabaseSubscription } from 'src/engine/core-modules/billing-webhook/utils/transform-stripe-subscription-event-to-database-subscription.util';
import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS } from 'src/engine/core-modules/billing/constants/billing-subscription-state-lock-options.constant';
import { WORKSPACE_ACTIVATING_SUBSCRIPTION_STATUSES } from 'src/engine/core-modules/billing/constants/workspace-activating-subscription-statuses.constant';
import { BillingCustomerEntity } from 'src/engine/core-modules/billing/entities/billing-customer.entity';
import { BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { BillingApplicationSyncService } from 'src/engine/core-modules/billing/services/billing-application-sync.service';
import { BillingWebhookEvent } from 'src/engine/core-modules/billing/enums/billing-webhook-events.enum';
import { BillingTrialExtensionService } from 'src/engine/core-modules/billing/services/billing-trial-extension.service';
import { StripeCustomerService } from 'src/engine/core-modules/billing/stripe/services/stripe-customer.service';
import { StripeInvoiceService } from 'src/engine/core-modules/billing/stripe/services/stripe-invoice.service';
import { StripeSubscriptionScheduleService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription-schedule.service';
import { StripeSubscriptionService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription.service';
import { type SubscriptionWithSchedule } from 'src/engine/core-modules/billing/types/billing-subscription-with-schedule.type';
import { buildBillingSubscriptionStateLockKey } from 'src/engine/core-modules/billing/utils/build-billing-subscription-state-lock-key.util';
import { computeBillingPeriodUpdate } from 'src/engine/core-modules/billing/utils/compute-billing-period-update.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import {
  CleanWorkspaceDeletionWarningUserVarsJob,
  type CleanWorkspaceDeletionWarningUserVarsJobData,
} from 'src/engine/workspace-manager/workspace-cleaner/jobs/clean-workspace-deletion-warning-user-vars.job';

@Injectable()
// oxlint-disable-next-line twenty/inject-workspace-repository
export class BillingWebhookSubscriptionService {
  protected readonly logger = new Logger(
    BillingWebhookSubscriptionService.name,
  );
  constructor(
    private readonly stripeCustomerService: StripeCustomerService,
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly billingApplicationSyncService: BillingApplicationSyncService,
    // Stripe webhook upserts conflict-resolve globally on stripeSubscriptionId.
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(BillingSubscriptionEntity)
    private readonly billingSubscriptionRepository: Repository<BillingSubscriptionEntity>,
    @InjectRepository(BillingSubscriptionItemEntity)
    private readonly billingSubscriptionItemRepository: Repository<BillingSubscriptionItemEntity>,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectWorkspaceScopedRepository(BillingCustomerEntity)
    private readonly billingCustomerRepository: WorkspaceScopedRepository<BillingCustomerEntity>,
    private readonly workspaceService: WorkspaceService,
    private readonly stripeSubscriptionScheduleService: StripeSubscriptionScheduleService,
    private readonly stripeSubscriptionService: StripeSubscriptionService,
    private readonly stripeInvoiceService: StripeInvoiceService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly cacheLockService: CacheLockService,
    private readonly billingTrialExtensionService: BillingTrialExtensionService,
  ) {}

  async processStripeEvent(
    workspaceId: string,
    event:
      | Stripe.CustomerSubscriptionUpdatedEvent
      | Stripe.CustomerSubscriptionCreatedEvent
      | Stripe.CustomerSubscriptionDeletedEvent,
  ) {
    return await this.cacheLockService.withLock(
      () => this.applySubscriptionEvent(workspaceId, event),
      buildBillingSubscriptionStateLockKey(String(event.data.object.customer)),
      BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS,
    );
  }

  private async applySubscriptionEvent(
    workspaceId: string,
    event:
      | Stripe.CustomerSubscriptionUpdatedEvent
      | Stripe.CustomerSubscriptionCreatedEvent
      | Stripe.CustomerSubscriptionDeletedEvent,
  ) {
    const { data, type } = event;

    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
      withDeleted: true,
    });

    if (!isDefined(workspace)) {
      throw new BillingException(
        `Workspace not found for subscription event ${event.id} / workspaceId: ${workspaceId}`,
        BillingExceptionCode.BILLING_SUBSCRIPTION_EVENT_WORKSPACE_NOT_FOUND,
        {
          userFriendlyMessage: msg`Workspace ${workspaceId} is not found.`,
        },
      );
    }

    if (
      isDefined(workspace.deletedAt) &&
      type !== BillingWebhookEvent.CUSTOMER_SUBSCRIPTION_DELETED
    ) {
      throw new BillingException(
        `Workspace not found for subscription event ${event.id} / workspaceId: ${workspaceId}`,
        BillingExceptionCode.BILLING_SUBSCRIPTION_EVENT_WORKSPACE_NOT_FOUND,
        {
          userFriendlyMessage: msg`Workspace ${workspaceId} is not found.`,
        },
      );
    }

    await this.billingCustomerRepository.upsert(
      workspaceId,
      transformStripeSubscriptionEventToDatabaseCustomer(workspaceId, data),
      {
        conflictPaths: ['workspaceId'],
        skipUpdateIfNoValuesChanged: true,
      },
    );

    const liveCustomerSubscriptions =
      await this.stripeSubscriptionScheduleService.listCustomerNotEndedSubscriptionsWithSchedule(
        String(data.object.customer),
      );

    const subscriptionFromList = liveCustomerSubscriptions.find(
      (customerSubscription) => customerSubscription.id === data.object.id,
    );

    const subscriptionWithSchedule = isDefined(subscriptionFromList)
      ? subscriptionFromList
      : await this.stripeSubscriptionScheduleService.getSubscriptionWithSchedule(
          data.object.id,
        );

    const allLiveSubscriptions = isDefined(subscriptionFromList)
      ? liveCustomerSubscriptions
      : [...liveCustomerSubscriptions, subscriptionWithSchedule];

    const incomingSubscription =
      transformStripeSubscriptionEventToDatabaseSubscription(
        workspaceId,
        subscriptionWithSchedule,
      );

    const storedSubscription = await this.billingSubscriptionRepository.findOne(
      {
        where: {
          stripeSubscriptionId: incomingSubscription.stripeSubscriptionId,
        },
        select: {
          id: true,
          currentPeriodStart: true,
          currentPeriodEnd: true,
          currentPeriodMaxSeats: true,
          trialEnd: true,
        },
        relations: [
          'billingSubscriptionItems',
          'billingSubscriptionItems.billingProduct',
        ],
      },
    );

    const isOtherSubscriptionLive = allLiveSubscriptions.some(
      (customerSubscription) => customerSubscription.id !== data.object.id,
    );

    if (!isOtherSubscriptionLive) {
      await this.billingTrialExtensionService.syncStripeTrialEnd({
        workspaceId,
        previousTrialEnd: storedSubscription?.trialEnd ?? null,
        status: incomingSubscription.status,
        trialEnd: incomingSubscription.trialEnd ?? null,
      });
    }

    await this.billingSubscriptionRepository.upsert(
      {
        ...incomingSubscription,
        ...computeBillingPeriodUpdate({
          incomingPeriodStart: incomingSubscription.currentPeriodStart,
          storedSubscription,
        }),
      },
      {
        conflictPaths: ['stripeSubscriptionId'],
        skipUpdateIfNoValuesChanged: true,
      },
    );

    const updatedBillingSubscription =
      await this.billingSubscriptionRepository.findOne({
        where: { workspaceId, stripeSubscriptionId: data.object.id },
      });

    if (!isDefined(updatedBillingSubscription)) {
      throw new BillingException(
        'Billing subscription not found after upsert',
        BillingExceptionCode.BILLING_SUBSCRIPTION_NOT_FOUND,
      );
    }

    await this.updateBillingSubscriptionItems(
      updatedBillingSubscription.id,
      event,
      subscriptionWithSchedule,
      workspaceId,
    );

    await this.workspaceCacheService.invalidateAndRecompute(workspace.id, [
      'currentBillingSubscription',
    ]);

    await this.applyWorkspaceActivation({
      workspaceId,
      liveSubscriptions: allLiveSubscriptions,
      eventId: event.id,
    });

    await this.stripeCustomerService.updateCustomerMetadataWorkspaceId(
      String(data.object.customer),
      workspaceId,
    );

    if (
      this.isSubscriptionStarting({
        event,
        status: incomingSubscription.status,
      })
    ) {
      await this.billingApplicationSyncService.enqueueApplicationsSync({
        workspaceId,
      });
    }

    if (shouldSetPendingInvoiceItemInterval(subscriptionWithSchedule)) {
      await this.stripeSubscriptionService.updateSubscription(
        subscriptionWithSchedule.id,
        { pending_invoice_item_interval: { interval: 'month' } },
      );
    }

    return {
      stripeSubscriptionId: data.object.id,
      stripeCustomerId: data.object.customer,
    };
  }

  private isSubscriptionStarting({
    event,
    status,
  }: {
    event:
      | Stripe.CustomerSubscriptionUpdatedEvent
      | Stripe.CustomerSubscriptionCreatedEvent
      | Stripe.CustomerSubscriptionDeletedEvent;
    status: SubscriptionStatus;
  }): boolean {
    if (!WORKSPACE_ACTIVATING_SUBSCRIPTION_STATUSES.includes(status)) {
      return false;
    }

    switch (event.type) {
      case BillingWebhookEvent.CUSTOMER_SUBSCRIPTION_CREATED:
        return true;
      case BillingWebhookEvent.CUSTOMER_SUBSCRIPTION_UPDATED:
        return (
          event.data.previous_attributes?.status ===
          SubscriptionStatus.Incomplete
        );
      default:
        return false;
    }
  }

  async syncWorkspaceActivation({
    workspaceId,
    stripeCustomerId,
    eventId,
  }: {
    workspaceId: string;
    stripeCustomerId: string;
    eventId: string;
  }) {
    return await this.cacheLockService.withLock(
      async () => {
        const liveSubscriptions =
          await this.stripeSubscriptionScheduleService.listCustomerNotEndedSubscriptionsWithSchedule(
            stripeCustomerId,
          );

        if (!isNonEmptyArray(liveSubscriptions)) {
          return;
        }

        await this.applyWorkspaceActivation({
          workspaceId,
          liveSubscriptions,
          eventId,
        });
      },
      buildBillingSubscriptionStateLockKey(stripeCustomerId),
      BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS,
    );
  }

  private async applyWorkspaceActivation({
    workspaceId,
    liveSubscriptions,
    eventId,
  }: {
    workspaceId: string;
    liveSubscriptions: SubscriptionWithSchedule[];
    eventId: string;
  }) {
    const subscriptionIdsWithExhaustedInvoice =
      await this.findSubscriptionIdsWithExhaustedInvoice(liveSubscriptions);

    const shouldSuspendWorkspace = liveSubscriptions.every(
      (customerSubscription) =>
        this.shouldSuspendWorkspace(customerSubscription, {
          hasExhaustedInvoice: subscriptionIdsWithExhaustedInvoice.has(
            customerSubscription.id,
          ),
        }),
    );
    const shouldReactivateWorkspace = liveSubscriptions.some(
      (customerSubscription) =>
        this.shouldReactivateWorkspace(customerSubscription, {
          hasExhaustedInvoice: subscriptionIdsWithExhaustedInvoice.has(
            customerSubscription.id,
          ),
        }),
    );

    if (shouldSuspendWorkspace) {
      const refreshedWorkspace = await this.workspaceRepository.findOne({
        where: { id: workspaceId },
        withDeleted: true,
      });

      if (!isDefined(refreshedWorkspace)) {
        throw new BillingException(
          `Workspace not found on re-read for subscription event ${eventId} / workspaceId: ${workspaceId}`,
          BillingExceptionCode.BILLING_SUBSCRIPTION_EVENT_WORKSPACE_NOT_FOUND,
          {
            userFriendlyMessage: msg`Workspace ${workspaceId} is not found.`,
          },
        );
      }

      if (!isDefined(refreshedWorkspace.deletedAt)) {
        switch (refreshedWorkspace.activationStatus) {
          case WorkspaceActivationStatus.PENDING_CREATION:
            await this.workspaceService.deleteWorkspace(workspaceId, true);
            break;
          case WorkspaceActivationStatus.ACTIVE:
            await this.workspaceService.suspendWorkspace(workspaceId);
            break;
          case WorkspaceActivationStatus.SUSPENDED:
          case WorkspaceActivationStatus.CREATED:
          case WorkspaceActivationStatus.ONGOING_CREATION:
          case WorkspaceActivationStatus.INACTIVE:
            break;
          default:
            assertUnreachable(refreshedWorkspace.activationStatus);
        }
      }
    } else if (shouldReactivateWorkspace) {
      const hasBeenReactivated =
        await this.workspaceService.reactivateWorkspace(workspaceId);

      if (hasBeenReactivated) {
        await this.messageQueueService.add<CleanWorkspaceDeletionWarningUserVarsJobData>(
          CleanWorkspaceDeletionWarningUserVarsJob.name,
          { workspaceId },
          {
            workspaceId,
            isWorkspaceJob: true,
          },
        );
      }
    }
  }

  // Stripe only marks a subscription unpaid when its latest invoice runs out of
  // retries, so an older unpaid invoice is invisible in the subscription status
  private async findSubscriptionIdsWithExhaustedInvoice(
    liveSubscriptions: SubscriptionWithSchedule[],
  ): Promise<Set<string>> {
    const subscriptionIds = new Set<string>();

    for (const subscription of liveSubscriptions) {
      if (
        !WORKSPACE_ACTIVATING_SUBSCRIPTION_STATUSES.includes(
          subscription.status as SubscriptionStatus,
        ) &&
        subscription.status !== SubscriptionStatus.PastDue
      ) {
        continue;
      }

      const openInvoices = await this.stripeInvoiceService.listOpenInvoices(
        subscription.id,
      );

      if (openInvoices.some(isInvoiceRetriesExhausted)) {
        subscriptionIds.add(subscription.id);
      }
    }

    return subscriptionIds;
  }

  shouldSuspendWorkspace(
    subscription: SubscriptionWithSchedule,
    { hasExhaustedInvoice }: { hasExhaustedInvoice: boolean },
  ): boolean {
    const status = subscription.status as SubscriptionStatus;

    const suspendedStatuses = [
      SubscriptionStatus.Canceled,
      SubscriptionStatus.Unpaid,
    ];

    if (suspendedStatuses.includes(status) || hasExhaustedInvoice) {
      return true;
    }

    const timeSinceTrialEnd = Date.now() / 1000 - (subscription.trial_end || 0);
    const hasTrialJustEnded =
      timeSinceTrialEnd > 0 && timeSinceTrialEnd < 60 * 60 * 24;

    const canceledDuringTrial =
      subscription.cancel_at_period_end &&
      isDefined(subscription.canceled_at) &&
      isDefined(subscription.trial_end) &&
      subscription.canceled_at <= subscription.trial_end;

    return (
      hasTrialJustEnded &&
      (status === SubscriptionStatus.PastDue || canceledDuringTrial)
    );
  }

  shouldReactivateWorkspace(
    subscription: SubscriptionWithSchedule,
    { hasExhaustedInvoice }: { hasExhaustedInvoice: boolean },
  ): boolean {
    const status = subscription.status as SubscriptionStatus;

    return (
      WORKSPACE_ACTIVATING_SUBSCRIPTION_STATUSES.includes(status) &&
      !hasExhaustedInvoice
    );
  }

  async updateBillingSubscriptionItems(
    subscriptionId: string,
    event:
      | Stripe.CustomerSubscriptionUpdatedEvent
      | Stripe.CustomerSubscriptionCreatedEvent
      | Stripe.CustomerSubscriptionDeletedEvent,
    liveSubscription: SubscriptionWithSchedule,
    workspaceId: string,
  ) {
    const deletedSubscriptionItemIds =
      getDeletedStripeSubscriptionItemIdsFromStripeSubscriptionEvent(event);

    if (deletedSubscriptionItemIds.length > 0) {
      await this.billingSubscriptionItemRepository.delete({
        billingSubscriptionId: subscriptionId,
        stripeSubscriptionItemId: In(deletedSubscriptionItemIds),
      });
    }

    await this.billingSubscriptionItemRepository.upsert(
      transformStripeSubscriptionEventToDatabaseSubscriptionItem(
        subscriptionId,
        { object: liveSubscription },
        workspaceId,
      ),
      {
        conflictPaths: ['stripeSubscriptionItemId'],
        skipUpdateIfNoValuesChanged: true,
      },
    );
  }
}
