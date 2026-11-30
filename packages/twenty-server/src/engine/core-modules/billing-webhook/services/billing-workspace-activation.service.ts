/* @license Enterprise */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { Repository } from 'typeorm';

import { computeWorkspaceActivationAction } from 'src/engine/core-modules/billing-webhook/utils/compute-workspace-activation-action.util';
import { getSubscriptionStatus } from 'src/engine/core-modules/billing-webhook/utils/transform-stripe-subscription-event-to-database-subscription.util';
import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS } from 'src/engine/core-modules/billing/constants/billing-subscription-state-lock-options.constant';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { StripeInvoiceService } from 'src/engine/core-modules/billing/stripe/services/stripe-invoice.service';
import { StripeSubscriptionScheduleService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription-schedule.service';
import { type SubscriptionWithSchedule } from 'src/engine/core-modules/billing/types/billing-subscription-with-schedule.type';
import { buildBillingSubscriptionStateLockKey } from 'src/engine/core-modules/billing/utils/build-billing-subscription-state-lock-key.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  CleanWorkspaceDeletionWarningUserVarsJob,
  type CleanWorkspaceDeletionWarningUserVarsJobData,
} from 'src/engine/workspace-manager/workspace-cleaner/jobs/clean-workspace-deletion-warning-user-vars.job';

const SUBSCRIPTION_STATUSES_WITH_INVOICE_RETRIES = [
  SubscriptionStatus.Active,
  SubscriptionStatus.PastDue,
];

@Injectable()
// oxlint-disable-next-line twenty/inject-workspace-repository
export class BillingWorkspaceActivationService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly workspaceService: WorkspaceService,
    private readonly stripeInvoiceService: StripeInvoiceService,
    private readonly stripeSubscriptionScheduleService: StripeSubscriptionScheduleService,
    private readonly cacheLockService: CacheLockService,
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  async syncCustomerWorkspaceActivation({
    workspaceId,
    stripeCustomerId,
  }: {
    workspaceId: string;
    stripeCustomerId: string;
  }): Promise<void> {
    await this.cacheLockService.withLock(
      async () => {
        const subscriptions =
          await this.stripeSubscriptionScheduleService.listCustomerNotEndedSubscriptionsWithSchedule(
            stripeCustomerId,
          );

        await this.syncWorkspaceActivation({ workspaceId, subscriptions });
      },
      buildBillingSubscriptionStateLockKey(stripeCustomerId),
      BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS,
    );
  }

  async syncWorkspaceActivation({
    workspaceId,
    subscriptions,
  }: {
    workspaceId: string;
    subscriptions: SubscriptionWithSchedule[];
  }): Promise<void> {
    const action = computeWorkspaceActivationAction({
      subscriptions,
      subscriptionIdsWithExhaustedInvoice:
        await this.findSubscriptionIdsWithExhaustedInvoice(subscriptions),
      nowInSeconds: Date.now() / 1000,
    });

    switch (action) {
      case 'suspend':
        return this.suspendWorkspace(workspaceId);
      case 'reactivate':
        return this.reactivateWorkspace(workspaceId);
      case 'none':
        return;
      default:
        assertUnreachable(action);
    }
  }

  private async findSubscriptionIdsWithExhaustedInvoice(
    subscriptions: SubscriptionWithSchedule[],
  ): Promise<Set<string>> {
    const subscriptionIds = new Set<string>();

    for (const subscription of subscriptions) {
      if (
        SUBSCRIPTION_STATUSES_WITH_INVOICE_RETRIES.includes(
          getSubscriptionStatus(subscription.status),
        ) &&
        (await this.stripeInvoiceService.hasExhaustedInvoice(subscription.id))
      ) {
        subscriptionIds.add(subscription.id);
      }
    }

    return subscriptionIds;
  }

  private async suspendWorkspace(workspaceId: string): Promise<void> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
      withDeleted: true,
    });

    if (!isDefined(workspace)) {
      throw new BillingException(
        `Workspace not found on re-read for activation sync / workspaceId: ${workspaceId}`,
        BillingExceptionCode.BILLING_WORKSPACE_NOT_FOUND,
        {
          userFriendlyMessage: msg`Workspace ${workspaceId} is not found.`,
        },
      );
    }

    if (isDefined(workspace.deletedAt)) {
      return;
    }

    switch (workspace.activationStatus) {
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
        assertUnreachable(workspace.activationStatus);
    }
  }

  private async reactivateWorkspace(workspaceId: string): Promise<void> {
    const hasBeenReactivated =
      await this.workspaceService.reactivateWorkspace(workspaceId);

    if (!hasBeenReactivated) {
      return;
    }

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
