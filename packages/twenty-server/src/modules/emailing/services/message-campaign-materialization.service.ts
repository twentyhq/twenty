import { CampaignDeliveryWorkspaceEntity } from 'src/modules/emailing/standard-objects/campaign-delivery.workspace-entity';
import { CAMPAIGN_SEND_RETRY_LIMIT } from 'src/engine/core-modules/emailing-domain/constants/campaign-send-retry-limit.constant';
import { CAMPAIGN_SEND_RETRY_BACKOFF } from 'src/engine/core-modules/emailing-domain/constants/campaign-send-retry-backoff.constant';
import { Injectable } from '@nestjs/common';

import { CAMPAIGN_DELIVERY_STATE } from 'src/engine/core-modules/emailing-domain/constants/campaign-delivery-state.constant';

import chunk from 'lodash.chunk';
import { In, type ObjectLiteral } from 'typeorm';
import { v4 } from 'uuid';

import { MATERIALIZE_CAMPAIGN_CHUNK_JOB } from 'src/engine/core-modules/emailing-domain/constants/campaign.constant';
import { SEND_CAMPAIGN_EMAIL_BATCH_JOB } from 'src/engine/core-modules/emailing-domain/constants/send-campaign-email-batch-job.constant';
import { resolveCampaignSendBatchSize } from 'src/engine/core-modules/emailing-domain/utils/resolve-campaign-send-batch-size.util';
import { type CampaignSendPacing } from 'src/engine/core-modules/emailing-domain/types/campaign-send-pacing.type';
import { type CampaignSender } from 'src/engine/core-modules/emailing-domain/types/campaign-sender.type';
import { type MaterializeCampaignChunkJobData } from 'src/engine/core-modules/emailing-domain/types/materialize-campaign-chunk-job-data.type';
import { type MaterializeCampaignJobData } from 'src/engine/core-modules/emailing-domain/types/materialize-campaign-job-data.type';
import { type SendCampaignEmailBatchJobData } from 'src/engine/core-modules/emailing-domain/types/send-campaign-email-batch-job-data.type';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { MessageChannelMetadataService } from 'src/engine/metadata-modules/message-channel/message-channel-metadata.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { computeChannelAssociationSource } from 'src/modules/connected-account/utils/compute-channel-association-source.util';
import { MessageCampaignLifecycleService } from 'src/modules/emailing/services/message-campaign-lifecycle.service';
import { MessageCampaignWorkspaceEntity } from 'src/modules/emailing/standard-objects/message-campaign.workspace-entity';
import { type CampaignRecipient } from 'src/engine/core-modules/emailing-domain/types/campaign-recipient.type';
import { type CampaignMessageRecipient } from 'src/modules/emailing/types/campaign-message-recipient.type';
import { buildCampaignMessageId } from 'src/modules/emailing/utils/build-campaign-message-id.util';
import { buildCampaignThreadExternalId } from 'src/modules/emailing/utils/build-campaign-thread-external-id.util';
import { computeCampaignSendPacing } from 'src/modules/emailing/utils/compute-campaign-send-pacing.util';
import { pickCampaignSender } from 'src/modules/emailing/utils/pick-campaign-sender.util';
import { compileCampaignEmailContent } from 'src/modules/emailing/utils/compile-campaign-email-content.util';
import { MessageDirection } from 'src/modules/messaging/common/enums/message-direction.enum';
import { MessageChannelMessageAssociationWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-channel-message-association.workspace-entity';
import { MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';
import { MessageThreadWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-thread.workspace-entity';
import { MessageWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message.workspace-entity';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  MessageCampaignStatus,
  MessageParticipantRole,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

const MATERIALIZATION_CHUNK_SIZE = 500;

type CampaignMessageRow = {
  recipient: CampaignMessageRecipient;
  messageId: string;
  threadId: string;
  temporaryExternalId: string;
};

@Injectable()
export class MessageCampaignMaterializationService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly messageCampaignLifecycleService: MessageCampaignLifecycleService,
    @InjectMessageQueue(MessageQueue.campaignQueue)
    private readonly messageQueueService: MessageQueueService,
    @InjectMessageQueue(MessageQueue.campaignSendQueue)
    private readonly campaignSendQueueService: MessageQueueService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly messageChannelMetadataService: MessageChannelMetadataService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async processMaterializeJob(data: MaterializeCampaignJobData): Promise<void> {
    const {
      workspaceId,
      campaignId,
      messageChannelId,
      userWorkspaceId,
      recipients,
      spreadOverMinutes,
    } = data;
    const sender = pickCampaignSender(data);

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const campaignRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
          MessageCampaignWorkspaceEntity,
        );

      const campaign = await campaignRepository.findOne({
        where: { id: campaignId },
      });

      if (
        !isDefined(campaign) ||
        campaign.status !== MessageCampaignStatus.SENDING
      ) {
        return;
      }

      const uniqueRecipients = this.deduplicateRecipientsByMessageId({
        campaignId,
        recipients,
      });

      const existingDeliveries = await this.workspaceOrmManager
        .getRepositoryWithoutPermissionChecks(CampaignDeliveryWorkspaceEntity, {
          shouldSkipEventEmission: true,
        })
        .find({
          where: { campaignId },
          select: { id: true, state: true },
        });
      const existingMessageIds = new Set(
        existingDeliveries.map((delivery) => delivery.id),
      );
      const queuedMessageIds = new Set(
        existingDeliveries
          .filter(
            (delivery) => delivery.state === CAMPAIGN_DELIVERY_STATE.QUEUED,
          )
          .map((delivery) => delivery.id),
      );

      const recipientsStrandedByAnEarlierAttempt = uniqueRecipients.filter(
        (recipient) => queuedMessageIds.has(recipient.messageId),
      );

      const recipientsToCreate = uniqueRecipients.filter(
        (recipient) => !existingMessageIds.has(recipient.messageId),
      );

      const sendPacing = computeCampaignSendPacing({
        sender,
        campaignId,
        sendJobCount: Math.ceil(
          (recipientsToCreate.length +
            recipientsStrandedByAnEarlierAttempt.length) /
            this.resolveSendBatchSize(sender),
        ),
        spreadOverMinutes,
      });

      const enqueuedChunkCount = await this.enqueueMaterializationChunks({
        workspaceId,
        campaignId,
        messageChannelId,
        sender,
        sendPacing,
        userWorkspaceId,
        recipientsToCreate,
        recipientsStrandedByAnEarlierAttempt,
      });

      // Only finalize here when there is no chunk left to run. Doing it while
      // chunks are still pending would see zero deliveries and settle the
      // campaign as SENT_WITH_ERRORS before a single message exists.
      if (enqueuedChunkCount === 0) {
        await this.messageCampaignLifecycleService.finalizeCampaignIfComplete({
          workspaceId,
          campaignId,
        });
      }
    }, buildSystemAuthContext(workspaceId));
  }

  private async enqueueMaterializationChunks({
    workspaceId,
    campaignId,
    messageChannelId,
    sender,
    sendPacing,
    userWorkspaceId,
    recipientsToCreate,
    recipientsStrandedByAnEarlierAttempt,
  }: {
    workspaceId: string;
    campaignId: string;
    messageChannelId: string;
    sender: CampaignSender;
    sendPacing: CampaignSendPacing | undefined;
    userWorkspaceId: string;
    recipientsToCreate: CampaignMessageRecipient[];
    recipientsStrandedByAnEarlierAttempt: CampaignMessageRecipient[];
  }): Promise<number> {
    const receivedAtIso = new Date().toISOString();

    const chunks: MaterializeCampaignChunkJobData[] = [
      ...chunk(recipientsToCreate, MATERIALIZATION_CHUNK_SIZE).map(
        (recipients) => ({ recipients, shouldCreateMessages: true }),
      ),
      ...chunk(
        recipientsStrandedByAnEarlierAttempt,
        MATERIALIZATION_CHUNK_SIZE,
      ).map((recipients) => ({ recipients, shouldCreateMessages: false })),
    ].map(({ recipients, shouldCreateMessages }) => ({
      ...sender,
      workspaceId,
      campaignId,
      messageChannelId,
      userWorkspaceId,
      receivedAtIso,
      shouldCreateMessages,
      recipients,
      sendPacing,
    }));

    if (chunks.length === 0) {
      return 0;
    }

    await this.messageQueueService.bulkAdd<MaterializeCampaignChunkJobData>(
      MATERIALIZE_CAMPAIGN_CHUNK_JOB,
      chunks.map((chunk) => ({
        data: chunk,
        workspaceId,
        isWorkspaceJob: true,
      })),
      { retryLimit: 3, backoff: CAMPAIGN_SEND_RETRY_BACKOFF },
    );

    return chunks.length;
  }

  async processMaterializeChunkJob(
    data: MaterializeCampaignChunkJobData,
  ): Promise<void> {
    const {
      workspaceId,
      campaignId,
      messageChannelId,
      userWorkspaceId,
      receivedAtIso,
      shouldCreateMessages,
      recipients,
      sendPacing,
    } = data;

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const campaignRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
          MessageCampaignWorkspaceEntity,
        );

      const campaign = await campaignRepository.findOne({
        where: { id: campaignId },
      });

      // A cancel between chunks stops the ones that have not run yet.
      if (
        !isDefined(campaign) ||
        campaign.status !== MessageCampaignStatus.SENDING
      ) {
        return;
      }

      if (shouldCreateMessages) {
        const { plainText: unrenderedText } = await compileCampaignEmailContent(
          campaign.bodyTemplate ?? '',
          null,
        );

        await this.insertCampaignMessages({
          workspaceId,
          userWorkspaceId,
          campaignId,
          messageChannelId,
          fromAddress: campaign.fromAddress?.primaryEmail ?? '',
          subjectTemplate: campaign.subject ?? '',
          text: unrenderedText,
          now: new Date(receivedAtIso),
          recipients: await this.rejectAlreadyMaterializedRecipients({
            campaignId,
            recipients,
          }),
        });
      }

      // Driven by the whole chunk rather than by the recipients that still
      // needed message rows: a retry after a failed insert sees their messages
      // already materialized, and those recipients would otherwise never get a
      // delivery row and never be sent. Existing rows are left untouched so a
      // retry cannot re-queue a delivery its send job already claimed or sent.
      await this.insertMissingQueuedDeliveries({
        campaignId,
        recipients,
      });

      await this.enqueueSendJobs({
        workspaceId,
        campaignId,
        sender: pickCampaignSender(data),
        sendPacing,
        userWorkspaceId,
        recipients,
      });

      await this.messageCampaignLifecycleService.finalizeCampaignIfComplete({
        workspaceId,
        campaignId,
      });
    }, buildSystemAuthContext(workspaceId));
  }

  // A retried chunk job must not insert the rows its previous attempt already
  // wrote: message ids are deterministic and would collide, and the thread,
  // association and participant rows would be duplicated under fresh ids.
  private async rejectAlreadyMaterializedRecipients({
    campaignId,
    recipients,
  }: {
    campaignId: string;
    recipients: CampaignMessageRecipient[];
  }): Promise<CampaignMessageRecipient[]> {
    if (recipients.length === 0) {
      return [];
    }

    const messageRepository =
      this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
        MessageWorkspaceEntity,
      );

    const alreadyMaterialized = await messageRepository.find({
      where: {
        messageCampaignId: campaignId,
        id: In(recipients.map((recipient) => recipient.messageId)),
      },
      select: { id: true },
    });

    if (alreadyMaterialized.length === 0) {
      return recipients;
    }

    const alreadyMaterializedIds = new Set(
      alreadyMaterialized.map((message) => message.id),
    );

    return recipients.filter(
      (recipient) => !alreadyMaterializedIds.has(recipient.messageId),
    );
  }

  private deduplicateRecipientsByMessageId({
    campaignId,
    recipients,
  }: {
    campaignId: string;
    recipients: CampaignRecipient[];
  }): CampaignMessageRecipient[] {
    const recipientsByMessageId = new Map<string, CampaignMessageRecipient>();

    for (const recipient of recipients) {
      const messageId = buildCampaignMessageId({
        campaignId,
        personId: recipient.personId,
      });

      if (!recipientsByMessageId.has(messageId)) {
        recipientsByMessageId.set(messageId, { ...recipient, messageId });
      }
    }

    return [...recipientsByMessageId.values()];
  }

  private async enqueueSendJobs({
    workspaceId,
    campaignId,
    sender,
    sendPacing,
    userWorkspaceId,
    recipients,
  }: {
    workspaceId: string;
    campaignId: string;
    sender: CampaignSender;
    sendPacing: CampaignSendPacing | undefined;
    userWorkspaceId: string;
    recipients: CampaignMessageRecipient[];
  }): Promise<void> {
    if (recipients.length === 0) {
      return;
    }

    const batchSize = this.resolveSendBatchSize(sender);

    await this.campaignSendQueueService.bulkAdd<SendCampaignEmailBatchJobData>(
      SEND_CAMPAIGN_EMAIL_BATCH_JOB,
      chunk(recipients, batchSize).map((batch) => ({
        data: {
          ...sender,
          workspaceId,
          campaignId,
          userWorkspaceId,
          recipients: batch.map((recipient) => ({
            messageId: recipient.messageId,
            personId: recipient.personId,
            email: recipient.email,
          })),
        },
        workspaceId,
        isWorkspaceJob: true,
      })),
      {
        retryLimit: CAMPAIGN_SEND_RETRY_LIMIT,
        backoff: CAMPAIGN_SEND_RETRY_BACKOFF,
        ...(isDefined(sendPacing)
          ? {
              groupKey: sendPacing.groupKey,
              limiter: { max: 1, durationMs: sendPacing.intervalMs },
            }
          : {}),
      },
    );
  }

  // An inbox takes one message per API call, and a job per message keeps a
  // failed send from re-queueing recipients the inbox already mailed.
  private resolveSendBatchSize(
    sender: Pick<CampaignSender, 'connectedAccountId'>,
  ): number {
    return isDefined(sender.connectedAccountId)
      ? 1
      : resolveCampaignSendBatchSize(
          this.twentyConfigService.get('EMAIL_SEND_RATE_LIMITING_LIMIT'),
        );
  }

  private async insertCampaignMessages({
    workspaceId,
    userWorkspaceId,
    campaignId,
    messageChannelId,
    fromAddress,
    subjectTemplate,
    text,
    now,
    recipients,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    campaignId: string;
    messageChannelId: string;
    fromAddress: string;
    subjectTemplate: string;
    text: string;
    now: Date;
    recipients: CampaignMessageRecipient[];
  }): Promise<void> {
    const [messageChannel, { flatFieldMetadataMaps, flatWorkspaceMemberMaps }] =
      await Promise.all([
        this.messageChannelMetadataService.findById({
          id: messageChannelId,
          workspaceId,
        }),
        this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatFieldMetadataMaps',
          'flatWorkspaceMemberMaps',
        ]),
      ]);

    if (!isDefined(messageChannel)) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} cannot be sent: its message channel ${messageChannelId} no longer exists`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    const associationSource = computeChannelAssociationSource({
      accountOwnerFieldUniversalIdentifier:
        STANDARD_OBJECTS.messageChannelMessageAssociation.fields.accountOwner
          .universalIdentifier,
      channel: messageChannel,
      flatFieldMetadataMaps,
      flatWorkspaceMemberMaps,
      userWorkspaceId,
    });

    await this.insertChunk({
      campaignId,
      messageChannelId,
      associationSource,
      fromAddress,
      subjectTemplate,
      text,
      now,
      rows: recipients.map((recipient) => ({
        recipient,
        messageId: recipient.messageId,
        threadId: v4(),
        temporaryExternalId: v4(),
      })),
    });
  }

  private async insertMissingQueuedDeliveries({
    campaignId,
    recipients,
  }: {
    campaignId: string;
    recipients: CampaignMessageRecipient[];
  }): Promise<void> {
    if (recipients.length === 0) {
      return;
    }

    await this.workspaceOrmManager
      .getRepositoryWithoutPermissionChecks(CampaignDeliveryWorkspaceEntity, {
        shouldSkipEventEmission: true,
      })
      .insert(
        recipients.map((recipient) => ({
          id: recipient.messageId,
          campaignId,
          personId: recipient.personId,
          recipientEmail: recipient.email,
          state: CAMPAIGN_DELIVERY_STATE.QUEUED,
        })),
        { onConflictDoNothing: true },
      );
  }

  private async insertChunk({
    campaignId,
    messageChannelId,
    associationSource,
    fromAddress,
    subjectTemplate,
    text,
    now,
    rows,
  }: {
    campaignId: string;
    messageChannelId: string;
    associationSource: Partial<
      Pick<
        MessageChannelMessageAssociationWorkspaceEntity,
        'accountOwnerId' | 'handle'
      >
    >;
    fromAddress: string;
    subjectTemplate: string;
    text: string;
    now: Date;
    rows: CampaignMessageRow[];
  }): Promise<void> {
    await this.workspaceOrmManager.runInWorkspaceTransaction(
      async (transactionScope) => {
        const repositoryFor = <T extends ObjectLiteral>(objectName: string) =>
          transactionScope.getRepositoryWithoutPermissionChecks<T>(objectName, {
            shouldSkipEventEmission: true,
          });

        await repositoryFor<MessageThreadWorkspaceEntity>(
          'messageThread',
        ).insert(rows.map((row) => ({ id: row.threadId })));

        await repositoryFor<MessageWorkspaceEntity>('message').insert(
          rows.map((row) => ({
            id: row.messageId,
            headerMessageId: row.temporaryExternalId,
            subject: subjectTemplate,
            text,
            receivedAt: now,
            messageThreadId: row.threadId,
            messageCampaignId: campaignId,
          })),
        );

        await repositoryFor<MessageChannelMessageAssociationWorkspaceEntity>(
          'messageChannelMessageAssociation',
        ).insert(
          rows.map((row) => ({
            id: v4(),
            messageId: row.messageId,
            messageChannelId,
            messageExternalId: row.temporaryExternalId,
            messageThreadExternalId: buildCampaignThreadExternalId({
              messageId: row.messageId,
              fromAddress,
            }),
            direction: MessageDirection.OUTGOING,
            ...associationSource,
          })),
        );

        await repositoryFor<MessageParticipantWorkspaceEntity>(
          'messageParticipant',
        ).insert(
          rows.flatMap((row) => [
            {
              id: v4(),
              messageId: row.messageId,
              role: MessageParticipantRole.FROM,
              handle: fromAddress,
              displayName: fromAddress,
            },
            {
              id: v4(),
              messageId: row.messageId,
              role: MessageParticipantRole.TO,
              handle: row.recipient.email,
              displayName: row.recipient.email,
              personId: row.recipient.personId,
              messageCampaignId: campaignId,
            },
          ]),
        );
      },
    );
  }
}
