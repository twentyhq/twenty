import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type APP_LOCALES, SOURCE_LOCALE } from 'twenty-shared/translations';
import {
  EmailOperation,
  MessageCampaignStatus,
  MessageChannelType,
} from 'twenty-shared/types';
import {
  canConnectedAccountPerformEmailOperation,
  getDomainFromEmail,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { CAMPAIGN_MAILBOX_PROVIDERS } from 'twenty-shared/constants';
import { In, IsNull, Raw, Repository } from 'typeorm';
import { z } from 'zod';

import { CAMPAIGN_SEND_RETRY_BACKOFF } from 'src/engine/core-modules/emailing-domain/constants/campaign-send-retry-backoff.constant';
import { CAMPAIGN_SEND_RETRY_LIMIT } from 'src/engine/core-modules/emailing-domain/constants/campaign-send-retry-limit.constant';
import { MATERIALIZE_CAMPAIGN_JOB } from 'src/engine/core-modules/emailing-domain/constants/campaign.constant';
import { type PreviewMessageCampaignSendOutputDTO } from 'src/engine/core-modules/emailing-domain/dtos/preview-message-campaign-send-output.dto';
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
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessageChannelMetadataService } from 'src/engine/metadata-modules/message-channel/message-channel-metadata.service';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { CampaignMailboxSendAllowanceService } from 'src/modules/emailing/services/campaign-mailbox-send-allowance.service';
import { CampaignMailboxSenderService } from 'src/modules/emailing/services/campaign-mailbox-sender.service';
import { CampaignVariableService } from 'src/modules/emailing/services/campaign-variable.service';
import { EmailBillingService } from 'src/modules/emailing/services/email-billing.service';
import { buildCampaignNotSendableExceptions } from 'src/modules/emailing/utils/build-campaign-not-sendable-exceptions.util';
import { buildCampaignSendRefusalException } from 'src/modules/emailing/utils/build-campaign-send-refusal-exception.util';
import { EmailingDomainSenderService } from 'src/modules/emailing/services/emailing-domain-sender.service';
import { MessageCampaignAudienceService } from 'src/modules/emailing/services/message-campaign-audience.service';
import { MessageCampaignLifecycleService } from 'src/modules/emailing/services/message-campaign-lifecycle.service';
import { MessageCampaignWorkspaceEntity } from 'src/modules/emailing/standard-objects/message-campaign.workspace-entity';
import { type PreparedCampaignSend } from 'src/modules/emailing/types/prepared-campaign-send.type';
import { type SendCampaignResult } from 'src/modules/emailing/types/send-campaign-result.type';
import { collectCampaignVariableNamesFromTemplatesOrThrow } from 'src/modules/emailing/utils/collect-campaign-variable-names-from-templates-or-throw.util';
import { renderCampaignEmail } from 'src/modules/emailing/utils/render-campaign-email.util';
import { sendableCampaignSchema } from 'src/modules/emailing/zod-schemas/sendable-campaign.zod-schema';

type SendableCampaign = z.infer<typeof sendableCampaignSchema>;

type ResolvedCampaignSender =
  | { emailingDomain: EmailingDomainEntity; mailboxChannel?: never }
  | { mailboxChannel: MessageChannelEntity; emailingDomain?: never };

const TEST_SEND_THROTTLE = { maxRequests: 3, windowMs: 24 * 60 * 60 * 1000 };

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
    private readonly rolePermissionsService: RolePermissionsService,
    private readonly campaignVariableService: CampaignVariableService,
    private readonly messageCampaignAudienceService: MessageCampaignAudienceService,
    private readonly messageCampaignLifecycleService: MessageCampaignLifecycleService,
    private readonly throttlerService: ThrottlerService,
    private readonly emailBillingService: EmailBillingService,
    private readonly i18nService: I18nService,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    private readonly campaignMailboxSenderService: CampaignMailboxSenderService,
    private readonly campaignMailboxSendAllowanceService: CampaignMailboxSendAllowanceService,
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
      resolvedSender,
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

    const { sender, messageChannelId } =
      resolvedSender.mailboxChannel !== undefined
        ? {
            sender: {
              connectedAccountId:
                resolvedSender.mailboxChannel.connectedAccountId,
            },
            messageChannelId: resolvedSender.mailboxChannel.id,
          }
        : {
            sender: { emailingDomainId: resolvedSender.emailingDomain.id },
            messageChannelId: (
              await this.messageChannelMetadataService.getOrCreateEmailGroupChannel(
                { fromAddress, userWorkspaceId, workspaceId },
              )
            ).id,
          };

    return {
      roleIds,
      sender,
      fromAddress,
      messageChannelId,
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

    const resolvedSender = await this.resolveSenderOrThrow({
      workspaceId,
      userWorkspaceId,
      fromAddress,
    });

    const { sendableRecipients, audience } =
      await this.messageCampaignAudienceService.resolveNormalizedAudience({
        workspaceId,
        listId,
        unsubscribeTopicId: unsubscribeTopicId ?? undefined,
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

    if (resolvedSender.mailboxChannel !== undefined) {
      await this.campaignMailboxSendAllowanceService.assertCanSendOrThrow({
        connectedAccountId: resolvedSender.mailboxChannel.connectedAccountId,
        handle: fromAddress,
        recipientCount: sendableRecipients.length,
      });
    }

    return {
      fromAddress,
      status,
      scheduledAt,
      resolvedSender,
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
    const {
      roleIds,
      sender,
      fromAddress,
      messageChannelId,
      sendableRecipients,
    } = prepared;

    const mailboxReservation = isDefined(sender.connectedAccountId)
      ? await this.campaignMailboxSendAllowanceService.reserveOrThrow({
          connectedAccountId: sender.connectedAccountId,
          handle: fromAddress,
          recipientCount: sendableRecipients.length,
        })
      : null;

    const releaseMailboxReservation = async () => {
      if (isDefined(mailboxReservation)) {
        await this.campaignMailboxSendAllowanceService.release(
          mailboxReservation,
        );
      }
    };

    const claimed = await this.messageCampaignLifecycleService
      .transitionCampaignStatus({
        workspaceId,
        campaignId,
        roleIds,
        from,
        to: MessageCampaignStatus.SENDING,
        scheduledAt: null,
        fromScheduledAt,
      })
      .catch(async (error) => {
        await releaseMailboxReservation();

        throw error;
      });

    if (!claimed) {
      await releaseMailboxReservation();

      throw new EmailingDomainException(
        `Campaign ${campaignId} is no longer sendable from ${from}`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    await this.messageQueueService
      .add<MaterializeCampaignJobData>(
        MATERIALIZE_CAMPAIGN_JOB,
        {
          ...sender,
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
        try {
          await this.messageCampaignLifecycleService.transitionCampaignStatus({
            workspaceId,
            campaignId,
            roleIds,
            from: MessageCampaignStatus.SENDING,
            to: from,
            scheduledAt: fromScheduledAt ?? null,
          });
        } finally {
          await releaseMailboxReservation();
        }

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

    const resolvedSender = await this.resolveSenderOrThrow({
      workspaceId,
      userWorkspaceId: spenders.userWorkspaceId ?? undefined,
      fromAddress,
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

    const result =
      resolvedSender.mailboxChannel !== undefined
        ? await this.campaignMailboxSenderService.sendEmail({
            workspaceId,
            connectedAccountId:
              resolvedSender.mailboxChannel.connectedAccountId,
            to: toAddress,
            template: {
              subject: rendered.subject,
              text: rendered.plainText,
              html: rendered.html,
            },
            unsubscribeTopicId,
          })
        : await this.emailingDomainSenderService.sendEmail(
            workspaceId,
            resolvedSender.emailingDomain.id,
            {
              from: fromAddress,
              to: [toAddress],
              subject: rendered.subject,
              text: rendered.plainText,
              html: rendered.html,
              sendKind: 'MARKETING',
              unsubscribeTopicId,
            },
          );

    await this.billAcceptedSend({ workspaceId, spenders, result });

    return result;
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

  private async resolveSenderOrThrow({
    workspaceId,
    userWorkspaceId,
    fromAddress,
  }: {
    workspaceId: string;
    userWorkspaceId?: string;
    fromAddress: string;
  }): Promise<ResolvedCampaignSender> {
    const mailboxChannels = await this.findMailboxChannels({
      workspaceId,
      fromAddress,
    });

    if (isNonEmptyArray(mailboxChannels)) {
      const ownMailboxChannel = mailboxChannels.find(
        (channel) =>
          channel.connectedAccount.userWorkspaceId === userWorkspaceId,
      );

      if (!isDefined(ownMailboxChannel)) {
        throw new EmailingDomainException(
          `${fromAddress} is another member's personal inbox`,
          EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
          {
            userFriendlyMessage: msg`Only its owner can send from the personal inbox ${fromAddress}. Pick another sender.`,
          },
        );
      }

      return { mailboxChannel: ownMailboxChannel };
    }

    return {
      emailingDomain: await this.findSendReadyEmailingDomainOrThrow({
        workspaceId,
        fromAddress,
      }),
    };
  }

  // An email group on the same address keeps sending through its domain, so
  // connecting a matching inbox never changes how existing campaigns send.
  private async findMailboxChannels({
    workspaceId,
    fromAddress,
  }: {
    workspaceId: string;
    fromAddress: string;
  }): Promise<MessageChannelEntity[]> {
    // Campaign addresses are stored lowercased; handles keep the case they
    // were connected with.
    const handleMatchingFromAddress = Raw(
      (alias) => `LOWER(${alias}) = :fromAddress`,
      { fromAddress: fromAddress.toLowerCase() },
    );

    const [mailboxChannels, hasEmailGroupChannel] = await Promise.all([
      this.messageChannelRepository.find({
        where: {
          workspaceId,
          type: MessageChannelType.EMAIL,
          connectedAccount: {
            handle: handleMatchingFromAddress,
            provider: In(CAMPAIGN_MAILBOX_PROVIDERS),
            scope: 'USER',
            archivedAt: IsNull(),
          },
        },
        relations: { connectedAccount: true },
      }),
      this.messageChannelRepository.exists({
        where: {
          workspaceId,
          type: MessageChannelType.EMAIL_GROUP,
          connectedAccount: { handle: handleMatchingFromAddress },
        },
      }),
    ]);

    if (hasEmailGroupChannel) {
      return [];
    }

    return mailboxChannels.filter(({ connectedAccount }) =>
      canConnectedAccountPerformEmailOperation({
        connectedAccount,
        operation: EmailOperation.SEND,
      }),
    );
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
