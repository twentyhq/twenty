import { PermissionsException } from 'src/engine/permissions/permissions.exception';
import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { Injectable, Logger } from '@nestjs/common';

import { MessageCampaignStatus } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { BillingService } from 'src/engine/core-modules/billing/services/billing.service';
import { CAMPAIGN_SEND_RETRY_BACKOFF } from 'src/engine/core-modules/emailing-domain/constants/campaign-send-retry-backoff.constant';
import { CAMPAIGN_SEND_RETRY_LIMIT } from 'src/engine/core-modules/emailing-domain/constants/campaign-send-retry-limit.constant';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { type SendScheduledCampaignJobData } from 'src/engine/core-modules/emailing-domain/types/send-scheduled-campaign-job-data.type';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { SEND_SCHEDULED_CAMPAIGN_JOB } from 'src/modules/emailing/constants/send-scheduled-campaign-job.constant';
import { EmailBillingService } from 'src/modules/emailing/services/email-billing.service';
import { MessageCampaignLifecycleService } from 'src/modules/emailing/services/message-campaign-lifecycle.service';
import { MessageCampaignService } from 'src/modules/emailing/services/message-campaign.service';
import { type SendCampaignResult } from 'src/modules/emailing/types/send-campaign-result.type';

@Injectable()
export class MessageCampaignScheduleService {
  private readonly logger = new Logger(MessageCampaignScheduleService.name);

  constructor(
    @InjectMessageQueue(MessageQueue.campaignQueue)
    private readonly campaignMessageQueueService: MessageQueueService,
    private readonly messageCampaignLifecycleService: MessageCampaignLifecycleService,
    private readonly messageCampaignService: MessageCampaignService,
    private readonly billingService: BillingService,
    private readonly emailBillingService: EmailBillingService,
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
  ) {}

  async sendNowOrScheduleOrThrow({
    workspaceId,
    userWorkspaceId,
    applicationId,
    campaignId,
    scheduledAt,
    spreadOverMinutes,
    expectedRecipientCount,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    applicationId?: string;
    campaignId: string;
    scheduledAt?: Date;
    spreadOverMinutes?: number;
    expectedRecipientCount?: number;
  }): Promise<SendCampaignResult> {
    const isPayingCustomer =
      await this.billingService.isPayingCustomer(workspaceId);

    if (!isPayingCustomer) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} cannot be sent: workspace ${workspaceId} is not on a paid plan`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_REQUIRES_PAID_PLAN,
      );
    }

    await this.emailBillingService.validateEmailSendOrThrow({
      workspaceId,
      spenders: { userWorkspaceId },
    });

    if (isDefined(scheduledAt)) {
      return this.schedule({
        workspaceId,
        userWorkspaceId,
        applicationId,
        campaignId,
        scheduledAt,
        spreadOverMinutes,
        expectedRecipientCount,
      });
    }

    return this.messageCampaignService.send({
      workspaceId,
      userWorkspaceId,
      campaignId,
      spreadOverMinutes,
      expectedRecipientCount,
    });
  }

  async schedule({
    workspaceId,
    userWorkspaceId,
    applicationId,
    campaignId,
    scheduledAt,
    spreadOverMinutes,
    expectedRecipientCount,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    applicationId?: string;
    campaignId: string;
    scheduledAt: Date;
    spreadOverMinutes?: number;
    expectedRecipientCount?: number;
  }): Promise<SendCampaignResult> {
    const {
      roleIds,
      sendableRecipients,
      audience,
      expectedStatus,
      expectedScheduledAt,
    } = await this.messageCampaignService.prepareCampaignSendOrThrow({
      workspaceId,
      userWorkspaceId,
      campaignId,
      requestedScheduledAt: scheduledAt,
      expectedRecipientCount,
    });

    const scheduled =
      await this.messageCampaignLifecycleService.transitionCampaignStatus({
        workspaceId,
        campaignId,
        roleIds,
        from: expectedStatus,
        fromScheduledAt: expectedScheduledAt ?? undefined,
        to: MessageCampaignStatus.SCHEDULED,
        scheduledAt,
      });

    if (!scheduled) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} is no longer sendable from ${expectedStatus}`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    await this.campaignMessageQueueService
      .add<SendScheduledCampaignJobData>(
        SEND_SCHEDULED_CAMPAIGN_JOB,
        {
          workspaceId,
          campaignId,
          userWorkspaceId,
          applicationId,
          scheduledAt: scheduledAt.toISOString(),
          spreadOverMinutes,
        },
        {
          delay: Math.max(scheduledAt.getTime() - Date.now(), 0),
          retryLimit: CAMPAIGN_SEND_RETRY_LIMIT,
          backoff: CAMPAIGN_SEND_RETRY_BACKOFF,
          workspaceId,
          isWorkspaceJob: true,
        },
      )
      .catch(async (error) => {
        await this.messageCampaignLifecycleService.transitionCampaignStatus({
          workspaceId,
          campaignId,
          roleIds,
          from: MessageCampaignStatus.SCHEDULED,
          fromScheduledAt: scheduledAt,
          to: expectedStatus,
          scheduledAt: expectedScheduledAt,
        });

        throw error;
      });

    return {
      campaignId,
      queuedCount: sendableRecipients.length,
      audience,
    };
  }

  async sendScheduled({
    workspaceId,
    campaignId,
    userWorkspaceId,
    applicationId,
    scheduledAt,
    spreadOverMinutes,
  }: SendScheduledCampaignJobData): Promise<void> {
    const scheduledAtDate = new Date(scheduledAt);

    const isStillScheduledForThisTime =
      await this.messageCampaignLifecycleService.isCampaignScheduledFor({
        workspaceId,
        campaignId,
        scheduledAt: scheduledAtDate,
      });

    if (!isStillScheduledForThisTime) {
      return;
    }

    const schedulerAuthContext = await this.userWorkspaceAuthContextService
      .resolve({ workspaceId, userWorkspaceId, applicationId })
      .catch(async (error) => {
        if (!(error instanceof AuthException)) {
          throw error;
        }

        await this.releaseUnsendableScheduledCampaign({
          workspaceId,
          campaignId,
          scheduledAt: scheduledAtDate,
          reason:
            'the member who scheduled it, or the app they used, can no longer act in the workspace',
        });

        return null;
      });

    if (!isDefined(schedulerAuthContext)) {
      return;
    }

    // Runs as the member who scheduled it, so it only reaches the records they can
    await withWorkspaceAuthContext(schedulerAuthContext, async () => {
      const prepared = await this.messageCampaignService
        .prepareCampaignSendOrThrow({
          workspaceId,
          userWorkspaceId,
          campaignId,
        })
        .catch(async (error) => {
          if (
            !(error instanceof EmailingDomainException) &&
            !(error instanceof PermissionsException)
          ) {
            throw error;
          }

          await this.releaseUnsendableScheduledCampaign({
            workspaceId,
            campaignId,
            scheduledAt: scheduledAtDate,
            reason: error.message,
          });

          return null;
        });

      if (!isDefined(prepared)) {
        return;
      }

      if (prepared.sendableRecipients.length === 0) {
        await this.releaseUnsendableScheduledCampaign({
          workspaceId,
          campaignId,
          scheduledAt: scheduledAtDate,
          reason: 'no recipient remains sendable',
        });

        return;
      }

      await this.messageCampaignService.claimAndMaterializeOrThrow({
        workspaceId,
        userWorkspaceId,
        campaignId,
        prepared,
        from: MessageCampaignStatus.SCHEDULED,
        fromScheduledAt: scheduledAtDate,
        spreadOverMinutes,
      });
    });
  }

  private async releaseUnsendableScheduledCampaign({
    workspaceId,
    campaignId,
    scheduledAt,
    reason,
  }: {
    workspaceId: string;
    campaignId: string;
    scheduledAt: Date;
    reason: string;
  }): Promise<void> {
    await this.messageCampaignLifecycleService.transitionCampaignStatus({
      workspaceId,
      campaignId,
      from: MessageCampaignStatus.SCHEDULED,
      to: MessageCampaignStatus.DRAFT,
      scheduledAt: null,
      fromScheduledAt: scheduledAt,
    });

    this.logger.warn(
      `Campaign ${campaignId} of workspace ${workspaceId} was released back to draft instead of being sent at ${scheduledAt.toISOString()}: ${reason}`,
    );
  }
}
