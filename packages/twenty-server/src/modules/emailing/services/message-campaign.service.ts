import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { CAMPAIGN_INBOX_SEND_LIMITS } from 'twenty-shared/constants';
import { type APP_LOCALES, SOURCE_LOCALE } from 'twenty-shared/translations';
import { MessageCampaignStatus, MessageChannelType } from 'twenty-shared/types';
import { getDomainFromEmail, isDefined } from 'twenty-shared/utils';
import { In, MoreThan } from 'typeorm';
import { z } from 'zod';

import { CAMPAIGN_DELIVERY_STATE } from 'src/engine/core-modules/emailing-domain/constants/campaign-delivery-state.constant';
import { CAMPAIGN_SEND_RETRY_BACKOFF } from 'src/engine/core-modules/emailing-domain/constants/campaign-send-retry-backoff.constant';
import { CAMPAIGN_SEND_RETRY_LIMIT } from 'src/engine/core-modules/emailing-domain/constants/campaign-send-retry-limit.constant';
import { MATERIALIZE_CAMPAIGN_JOB } from 'src/engine/core-modules/emailing-domain/constants/campaign.constant';
import { type PreviewMessageCampaignSendOutputDTO } from 'src/engine/core-modules/emailing-domain/dtos/preview-message-campaign-send-output.dto';
import { type EmailingDomainEmailTemplate } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-email-template.type';
import { EmailingDomainStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-status.type';
import { type EmailingDomainSendEmailResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-result.type';
import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { type MaterializeCampaignJobData } from 'src/engine/core-modules/emailing-domain/types/materialize-campaign-job-data.type';
import { countDeliveredRecipients } from 'src/engine/core-modules/emailing-domain/utils/count-delivered-recipients.util';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { type UsageSpenders } from 'src/engine/core-modules/usage/types/usage-spenders.type';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessageChannelMetadataService } from 'src/engine/metadata-modules/message-channel/message-channel-metadata.service';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { CampaignSenderService } from 'src/modules/emailing/services/campaign-sender.service';
import { CampaignVariableService } from 'src/modules/emailing/services/campaign-variable.service';
import { EmailBillingService } from 'src/modules/emailing/services/email-billing.service';
import { buildCampaignNotSendableExceptions } from 'src/modules/emailing/utils/build-campaign-not-sendable-exceptions.util';
import { buildCampaignSendRefusalException } from 'src/modules/emailing/utils/build-campaign-send-refusal-exception.util';
import { EmailingDomainSenderService } from 'src/modules/emailing/services/emailing-domain-sender.service';
import { MessageCampaignAudienceService } from 'src/modules/emailing/services/message-campaign-audience.service';
import { MessageCampaignLifecycleService } from 'src/modules/emailing/services/message-campaign-lifecycle.service';
import { MessageSuppressionService } from 'src/modules/emailing/services/message-suppression.service';
import { CampaignDeliveryWorkspaceEntity } from 'src/modules/emailing/standard-objects/campaign-delivery.workspace-entity';
import { MessageCampaignWorkspaceEntity } from 'src/modules/emailing/standard-objects/message-campaign.workspace-entity';
import { type PreparedCampaignSend } from 'src/modules/emailing/types/prepared-campaign-send.type';
import { type SendCampaignResult } from 'src/modules/emailing/types/send-campaign-result.type';
import { collectCampaignVariableNamesFromTemplatesOrThrow } from 'src/modules/emailing/utils/collect-campaign-variable-names-from-templates-or-throw.util';
import { renderCampaignEmail } from 'src/modules/emailing/utils/render-campaign-email.util';
import { sendableCampaignSchema } from 'src/modules/emailing/zod-schemas/sendable-campaign.zod-schema';
import { MessageDirection } from 'src/modules/messaging/common/enums/message-direction.enum';
import { MessageChannelMessageAssociationWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-channel-message-association.workspace-entity';

type SendableCampaign = z.infer<typeof sendableCampaignSchema>;

const TEST_SEND_THROTTLE = { maxRequests: 3, windowMs: 24 * 60 * 60 * 1000 };

const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class MessageCampaignService {
  private readonly logger = new Logger(MessageCampaignService.name);

  constructor(
    @InjectWorkspaceScopedRepository(EmailingDomainEntity)
    private readonly emailingDomainRepository: WorkspaceScopedRepository<EmailingDomainEntity>,
    @InjectMessageQueue(MessageQueue.campaignQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly emailingDomainSenderService: EmailingDomainSenderService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly messageChannelMetadataService: MessageChannelMetadataService,
    private readonly campaignSenderService: CampaignSenderService,
    private readonly messageSuppressionService: MessageSuppressionService,
    private readonly rolePermissionsService: RolePermissionsService,
    private readonly campaignVariableService: CampaignVariableService,
    private readonly messageCampaignAudienceService: MessageCampaignAudienceService,
    private readonly messageCampaignLifecycleService: MessageCampaignLifecycleService,
    private readonly throttlerService: ThrottlerService,
    private readonly emailBillingService: EmailBillingService,
    private readonly i18nService: I18nService,
  ) {}

  async send({
    workspaceId,
    userWorkspaceId,
    campaignId,
    spreadOverMinutes,
    expectedRecipientCount,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    campaignId: string;
    spreadOverMinutes?: number;
    expectedRecipientCount?: number;
  }): Promise<SendCampaignResult> {
    const prepared = await this.prepareCampaignSendOrThrow({
      workspaceId,
      userWorkspaceId,
      campaignId,
      expectedRecipientCount,
    });

    return this.claimAndMaterializeOrThrow({
      workspaceId,
      userWorkspaceId,
      campaignId,
      prepared,
      from: prepared.expectedStatus,
      fromScheduledAt: prepared.expectedScheduledAt ?? undefined,
      spreadOverMinutes,
    });
  }

  async previewSend({
    workspaceId,
    userWorkspaceId,
    campaignId,
    scheduledAt,
    locale,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    campaignId: string;
    scheduledAt?: Date;
    locale?: keyof typeof APP_LOCALES;
  }): Promise<PreviewMessageCampaignSendOutputDTO> {
    const checkFailure = await this.checkCampaignSendOrThrow({
      workspaceId,
      userWorkspaceId,
      campaignId,
      requestedScheduledAt: scheduledAt,
    })
      .then(() => null)
      .catch((error) => {
        if (!(error instanceof EmailingDomainException)) {
          throw error;
        }

        return error;
      });

    const audience = await this.previewCampaignAudienceOrNull({
      workspaceId,
      campaignId,
    });

    const sendBlocker =
      checkFailure ??
      (audience?.sendable === 0
        ? new EmailingDomainException(
            `Campaign ${campaignId} has no sendable recipient`,
            EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
            {
              userFriendlyMessage: msg`No one on this list can receive the campaign.`,
            },
          )
        : null);

    const i18n = this.i18nService.getI18nInstance(locale ?? SOURCE_LOCALE);

    return {
      audience,
      blockers: isDefined(sendBlocker)
        ? [
            {
              code: sendBlocker.code,
              message: i18n._(sendBlocker.userFriendlyMessage),
            },
          ]
        : [],
    };
  }

  async prepareCampaignSendOrThrow({
    workspaceId,
    userWorkspaceId,
    campaignId,
    requestedScheduledAt,
    expectedRecipientCount,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    campaignId: string;
    requestedScheduledAt?: Date;
    expectedRecipientCount?: number;
  }): Promise<PreparedCampaignSend> {
    const roleIds =
      await this.rolePermissionsService.findUserWorkspaceRoleIdsOrThrow({
        workspaceId,
        userWorkspaceId,
      });

    const {
      fromAddress,
      status,
      scheduledAt: currentScheduledAt,
      sendableRecipients,
      audience,
    } = await this.checkCampaignSendOrThrow({
      workspaceId,
      userWorkspaceId,
      campaignId,
      requestedScheduledAt,
    });

    if (
      isDefined(expectedRecipientCount) &&
      sendableRecipients.length !== expectedRecipientCount
    ) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} would now reach ${sendableRecipients.length} recipient(s), not the ${expectedRecipientCount} that were approved`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    const messageChannel =
      await this.messageChannelMetadataService.getOrCreateCampaignChannel({
        fromAddress,
        userWorkspaceId,
        workspaceId,
      });

    return {
      roleIds,
      messageChannelId: messageChannel.id,
      sendableRecipients,
      audience,
      expectedStatus: status,
      expectedScheduledAt: currentScheduledAt ?? null,
    };
  }

  private async checkCampaignSendOrThrow({
    workspaceId,
    userWorkspaceId,
    campaignId,
    requestedScheduledAt,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    campaignId: string;
    requestedScheduledAt?: Date;
  }) {
    if (
      isDefined(requestedScheduledAt) &&
      requestedScheduledAt.getTime() <= Date.now()
    ) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} cannot be scheduled for ${requestedScheduledAt.toISOString()}, which is not in the future`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_SCHEDULE_NOT_IN_FUTURE,
      );
    }

    const { fromAddress, listId, unsubscribeTopicId, status, scheduledAt } =
      await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
        const { fromAddress, listId, unsubscribeTopicId, status, scheduledAt } =
          await this.findSendableCampaignOrThrow({
            workspaceId,
            campaignId,
          });

        return {
          fromAddress: fromAddress.primaryEmail,
          listId,
          unsubscribeTopicId,
          status,
          scheduledAt,
        };
      });

    const messageChannel =
      await this.messageChannelMetadataService.findCampaignChannel({
        fromAddress,
        userWorkspaceId,
        workspaceId,
      });

    const { sendableRecipients, audience } =
      await this.messageCampaignAudienceService.resolveNormalizedAudience({
        workspaceId,
        listId,
        unsubscribeTopicId: unsubscribeTopicId ?? undefined,
      });

    await this.validateSenderOrThrow({
      workspaceId,
      userWorkspaceId,
      fromAddress,
      messageChannel,
      recipientCount: sendableRecipients.length,
      sendAt: requestedScheduledAt ?? new Date(),
    });

    const sendRefusal = await this.emailBillingService.findEmailSendRefusal({
      workspaceId,
      spenders: { userWorkspaceId },
      emailCount: sendableRecipients.length,
    });

    if (sendableRecipients.length > 0 && isDefined(sendRefusal)) {
      throw buildCampaignSendRefusalException({
        campaignId,
        recipientCount: sendableRecipients.length,
        sendRefusal,
      });
    }

    return {
      fromAddress,
      status,
      scheduledAt,
      sendableRecipients,
      audience,
    };
  }

  async claimAndMaterializeOrThrow({
    workspaceId,
    userWorkspaceId,
    campaignId,
    prepared,
    from,
    fromScheduledAt,
    spreadOverMinutes,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    campaignId: string;
    prepared: PreparedCampaignSend;
    from: MessageCampaignStatus;
    fromScheduledAt?: Date;
    spreadOverMinutes?: number;
  }): Promise<SendCampaignResult> {
    const { roleIds, messageChannelId, sendableRecipients } = prepared;

    const claimed =
      await this.messageCampaignLifecycleService.transitionCampaignStatus({
        workspaceId,
        campaignId,
        roleIds,
        from,
        to: MessageCampaignStatus.SENDING,
        scheduledAt: null,
        fromScheduledAt,
      });

    if (!claimed) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} is no longer sendable from ${from}`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    await this.messageQueueService
      .add<MaterializeCampaignJobData>(
        MATERIALIZE_CAMPAIGN_JOB,
        {
          workspaceId,
          campaignId,
          messageChannelId,
          userWorkspaceId,
          recipients: sendableRecipients,
          spreadOverMinutes,
        },
        {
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
          from: MessageCampaignStatus.SENDING,
          to: from,
          scheduledAt: fromScheduledAt ?? null,
        });

        throw error;
      });

    return {
      campaignId,
      queuedCount: sendableRecipients.length,
      audience: prepared.audience,
    };
  }

  async sendCampaignTest({
    workspaceId,
    userWorkspaceId,
    campaignId,
    toAddress,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    campaignId: string;
    toAddress: string;
  }): Promise<EmailingDomainSendEmailResult> {
    const campaign = await this.workspaceOrmManager.executeInWorkspaceContext(
      () =>
        this.workspaceOrmManager
          .getRepository(MessageCampaignWorkspaceEntity)
          .findOne({ where: { id: campaignId } }),
    );

    if (!isDefined(campaign)) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} not found`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_FOUND,
      );
    }

    if (
      !isNonEmptyString(campaign.fromAddress?.primaryEmail) ||
      !isNonEmptyString(campaign.subject) ||
      !isNonEmptyString(campaign.bodyTemplate)
    ) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} needs a from address, a subject and a body before a test send`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    return this.sendTest({
      workspaceId,
      spenders: { userWorkspaceId },
      toAddress,
      subject: campaign.subject,
      html: campaign.bodyTemplate,
      fromAddress: campaign.fromAddress.primaryEmail,
      unsubscribeTopicId: campaign.unsubscribeTopicId ?? undefined,
    });
  }

  async sendTest({
    workspaceId,
    spenders,
    toAddress,
    subject,
    html,
    fromAddress,
    unsubscribeTopicId,
  }: {
    workspaceId: string;
    spenders: UsageSpenders;
    toAddress: string;
    subject: string;
    html: string;
    fromAddress: string;
    unsubscribeTopicId?: string;
  }): Promise<EmailingDomainSendEmailResult> {
    await this.emailBillingService.validateEmailSendOrThrow({
      workspaceId,
      spenders,
    });

    const messageChannel =
      await this.messageChannelMetadataService.findCampaignChannel({
        fromAddress,
        userWorkspaceId: spenders.userWorkspaceId,
        workspaceId,
      });

    await this.validateSenderOrThrow({
      workspaceId,
      userWorkspaceId: spenders.userWorkspaceId,
      fromAddress,
      messageChannel,
      recipientCount: 1,
      sendAt: new Date(),
    });

    await this.campaignVariableService.assertKnownVariables(
      workspaceId,
      collectCampaignVariableNamesFromTemplatesOrThrow({
        subject,
        bodyTemplate: html,
      }),
    );

    const variables =
      await this.campaignVariableService.buildVariablesForPerson(
        workspaceId,
        null,
      );
    const rendered = await renderCampaignEmail({
      subjectTemplate: subject,
      bodyTemplate: html,
      variables,
    });

    await this.throttlerService.tokenBucketThrottleOrThrow(
      `message-campaign-test-send:throttler:${workspaceId}`,
      1,
      TEST_SEND_THROTTLE.maxRequests,
      TEST_SEND_THROTTLE.windowMs,
    );

    const result = await this.sendTestEmail({
      workspaceId,
      messageChannel,
      fromAddress,
      toAddress,
      template: {
        subject: rendered.subject,
        text: rendered.plainText,
        html: rendered.html,
      },
      unsubscribeTopicId,
    });

    await this.billAcceptedSend({ workspaceId, spenders, result });

    return result;
  }

  private async sendTestEmail({
    workspaceId,
    messageChannel,
    fromAddress,
    toAddress,
    template,
    unsubscribeTopicId,
  }: {
    workspaceId: string;
    messageChannel: MessageChannelEntity | null;
    fromAddress: string;
    toAddress: string;
    template: EmailingDomainEmailTemplate;
    unsubscribeTopicId?: string;
  }): Promise<EmailingDomainSendEmailResult> {
    switch (messageChannel?.type) {
      case MessageChannelType.EMAIL:
        return this.sendTestEmailFromMailbox({
          connectedAccount: messageChannel.connectedAccount,
          toAddress,
          template,
          unsubscribeTopicId,
        });
      default: {
        const emailingDomain = await this.findSendReadyEmailingDomainOrThrow({
          workspaceId,
          fromAddress,
        });

        return this.emailingDomainSenderService.sendEmail(
          workspaceId,
          emailingDomain.id,
          {
            ...template,
            from: fromAddress,
            to: [toAddress],
            sendKind: 'MARKETING',
            unsubscribeTopicId,
          },
        );
      }
    }
  }

  private async sendTestEmailFromMailbox({
    connectedAccount,
    toAddress,
    template,
    unsubscribeTopicId,
  }: {
    connectedAccount: ConnectedAccountEntity;
    toAddress: string;
    template: EmailingDomainEmailTemplate;
    unsubscribeTopicId?: string;
  }): Promise<EmailingDomainSendEmailResult> {
    const blockedAddresses =
      await this.messageSuppressionService.findBlockedRecipientAddresses({
        workspaceId: connectedAccount.workspaceId,
        sendKind: 'MARKETING',
        emailAddresses: [toAddress],
        unsubscribeTopicId,
      });

    if (blockedAddresses.size > 0) {
      throw new EmailingDomainException(
        `Test email recipient ${toAddress} is suppressed`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
        { userFriendlyMessage: msg`${toAddress} has unsubscribed.` },
      );
    }

    const {
      entries: [{ messageId, headerMessageId, errorMessage }],
    } = await this.campaignSenderService.sendBatch({
      campaignBatch: {
        template,
        recipients: [{ email: toAddress, replacements: {} }],
        unsubscribeTopicId,
      },
      connectedAccount,
    });

    if (!isDefined(messageId)) {
      throw new EmailingDomainException(
        `Test email from ${connectedAccount.handle} was not sent: ${errorMessage}`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
        {
          userFriendlyMessage: msg`The test email could not be sent from ${connectedAccount.handle}.`,
        },
      );
    }

    return {
      messageId,
      headerMessageId,
      deliveredRecipients: { to: [toAddress], cc: [], bcc: [] },
    };
  }

  // The provider already accepted the mail, so a billing failure must not invite a resend
  private async billAcceptedSend({
    workspaceId,
    spenders,
    result,
  }: {
    workspaceId: string;
    spenders: UsageSpenders;
    result: Pick<
      EmailingDomainSendEmailResult,
      'messageId' | 'deliveredRecipients'
    >;
  }): Promise<void> {
    await this.emailBillingService
      .billSentEmails({
        workspaceId,
        spenders,
        sentEmailCount: countDeliveredRecipients(result.deliveredRecipients),
      })
      .catch((error) => {
        this.logger.error(
          `Workspace ${workspaceId} sent email ${result.messageId} but failed to bill it, so this send is unbilled: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      });
  }

  private async validateSenderOrThrow({
    workspaceId,
    userWorkspaceId,
    fromAddress,
    messageChannel,
    recipientCount,
    sendAt,
  }: {
    workspaceId: string;
    userWorkspaceId?: string | null;
    fromAddress: string;
    messageChannel: MessageChannelEntity | null;
    recipientCount: number;
    sendAt: Date;
  }): Promise<void> {
    const isInboxOfAnotherMember =
      !isDefined(messageChannel) &&
      (await this.messageChannelMetadataService.isInboxOfAnotherMember({
        handle: fromAddress,
        userWorkspaceId,
        workspaceId,
      }));

    if (isInboxOfAnotherMember) {
      throw new EmailingDomainException(
        `${fromAddress} is the personal inbox of another member`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
        {
          userFriendlyMessage: msg`Only its owner can send from the personal inbox ${fromAddress}. Pick another sender.`,
        },
      );
    }

    switch (messageChannel?.type) {
      case MessageChannelType.EMAIL:
        await this.validateMailboxOrThrow({
          messageChannel,
          recipientCount,
          sendAt,
        });
        break;
      default:
        await this.findSendReadyEmailingDomainOrThrow({
          workspaceId,
          fromAddress,
        });
    }
  }

  private async validateMailboxOrThrow({
    messageChannel,
    recipientCount,
    sendAt,
  }: {
    messageChannel: Pick<MessageChannelEntity, 'id' | 'connectedAccount'>;
    recipientCount: number;
    sendAt: Date;
  }): Promise<void> {
    const { authFailedAt, handle } = messageChannel.connectedAccount;

    if (isDefined(authFailedAt)) {
      throw new EmailingDomainException(
        `Message channel ${messageChannel.id} cannot send: its connected account must be reconnected`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
        {
          userFriendlyMessage: msg`Reconnect ${handle} in Settings to send from it.`,
        },
      );
    }

    const { emailsPerDay } = CAMPAIGN_INBOX_SEND_LIMITS;

    const sentEmailCount = await this.countEmailsSentFromMailbox({
      messageChannelId: messageChannel.id,
      sentAfter: new Date(sendAt.getTime() - ONE_DAY_IN_MS),
    });

    const remainingEmailCount = Math.max(emailsPerDay - sentEmailCount, 0);

    if (recipientCount > remainingEmailCount) {
      throw new EmailingDomainException(
        `Message channel ${messageChannel.id} sent ${sentEmailCount} email(s) in the last day and cannot send ${recipientCount} more`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_USAGE_LIMIT_REACHED,
        {
          userFriendlyMessage: msg`A personal inbox can send ${emailsPerDay} emails a day. ${handle} has ${remainingEmailCount} left and this campaign has ${recipientCount}. Use a shared inbox instead.`,
        },
      );
    }
  }

  private async countEmailsSentFromMailbox({
    messageChannelId,
    sentAfter,
  }: {
    messageChannelId: string;
    sentAfter: Date;
  }): Promise<number> {
    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const outgoingMessages = await this.workspaceOrmManager
        .getRepositoryWithoutPermissionChecks(
          MessageChannelMessageAssociationWorkspaceEntity,
        )
        .find({
          where: {
            messageChannelId,
            direction: MessageDirection.OUTGOING,
            message: { receivedAt: MoreThan(sentAfter) },
          },
          select: { id: true, messageId: true },
        });

      const unsentCampaignEmailCount = await this.workspaceOrmManager
        .getRepositoryWithoutPermissionChecks(CampaignDeliveryWorkspaceEntity)
        .count({
          where: {
            id: In(outgoingMessages.map(({ messageId }) => messageId)),
            state: In([
              CAMPAIGN_DELIVERY_STATE.SKIPPED,
              CAMPAIGN_DELIVERY_STATE.FAILED,
            ]),
          },
        });

      return outgoingMessages.length - unsentCampaignEmailCount;
    });
  }

  private async findSendReadyEmailingDomainOrThrow({
    workspaceId,
    fromAddress,
  }: {
    workspaceId: string;
    fromAddress: string;
  }): Promise<EmailingDomainEntity> {
    const emailingDomain = await this.emailingDomainRepository.findOne(
      workspaceId,
      {
        where: {
          domain: getDomainFromEmail(fromAddress)?.toLowerCase(),
          status: EmailingDomainStatus.VERIFIED,
        },
      },
    );

    if (!isDefined(emailingDomain)) {
      throw new EmailingDomainException(
        `No verified emailing domain matches the from address ${fromAddress}`,
        EmailingDomainExceptionCode.EMAILING_DOMAIN_NOT_VERIFIED,
      );
    }

    if (
      emailingDomain.unsubscribeHostnameStatus !==
        UnsubscribeHostnameStatus.ACTIVE ||
      !isNonEmptyString(emailingDomain.unsubscribeHostname)
    ) {
      throw new EmailingDomainException(
        `Cannot send email for ${emailingDomain.domain}: unsubscribe domain is not active (status: ${emailingDomain.unsubscribeHostnameStatus})`,
        EmailingDomainExceptionCode.EMAILING_DOMAIN_UNSUBSCRIBE_NOT_READY,
      );
    }

    return emailingDomain;
  }

  private async previewCampaignAudienceOrNull({
    workspaceId,
    campaignId,
  }: {
    workspaceId: string;
    campaignId: string;
  }) {
    const campaign = await this.workspaceOrmManager.executeInWorkspaceContext(
      () =>
        this.workspaceOrmManager
          .getRepository(MessageCampaignWorkspaceEntity)
          .findOne({ where: { id: campaignId }, relations: { list: true } }),
    );

    if (
      !isDefined(campaign) ||
      !isDefined(campaign.list) ||
      isDefined(campaign.list.deletedAt)
    ) {
      return null;
    }

    return this.messageCampaignAudienceService.previewAudience({
      workspaceId,
      listId: campaign.list.id,
      unsubscribeTopicId: campaign.unsubscribeTopicId ?? undefined,
    });
  }

  private async findSendableCampaignOrThrow({
    workspaceId,
    campaignId,
  }: {
    workspaceId: string;
    campaignId: string;
  }): Promise<SendableCampaign> {
    const campaignRepository = this.workspaceOrmManager.getRepository(
      MessageCampaignWorkspaceEntity,
    );

    const campaign = await campaignRepository.findOne({
      where: { id: campaignId },
      relations: { list: true },
    });

    if (!isDefined(campaign)) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} not found`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_FOUND,
      );
    }

    const isListInTrash =
      isDefined(campaign.listId) &&
      (!isDefined(campaign.list) || isDefined(campaign.list.deletedAt));

    if (isListInTrash) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} is not sendable: list ${campaign.listId} is in the trash`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
        {
          userFriendlyMessage: msg`This campaign's list is in the trash. Restore it or pick another list in the To field.`,
        },
      );
    }

    const sendableCampaign = sendableCampaignSchema.safeParse(campaign);

    if (!sendableCampaign.success) {
      const [firstNotSendableException] = buildCampaignNotSendableExceptions({
        campaignId,
        issues: sendableCampaign.error.issues,
      });

      throw firstNotSendableException;
    }

    await this.campaignVariableService.assertKnownVariables(
      workspaceId,
      collectCampaignVariableNamesFromTemplatesOrThrow({
        subject: sendableCampaign.data.subject,
        bodyTemplate: sendableCampaign.data.bodyTemplate,
      }),
    );

    return sendableCampaign.data;
  }
}
