import { randomBytes } from 'crypto';

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import {
  canConnectedAccountPerformEmailOperation,
  getDomainFromEmail,
  isDefined,
} from 'twenty-shared/utils';
import { In, IsNull, Not, Repository } from 'typeorm';

import {
  ConnectedAccountProvider,
  EmailOperation,
  MessageChannelContactAutoCreationPolicy,
  MessageChannelPendingGroupEmailsAction,
  MessageChannelSyncStage,
  MessageChannelSyncStatus,
  MessageChannelType,
  MessageChannelVisibility,
} from 'twenty-shared/types';

import { ChannelVisibilityRuleSyncSchedulerService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync-scheduler.service';
import { EmailingDomainDriver } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-driver.type';
import { EmailingDomainService } from 'src/engine/core-modules/emailing-domain/services/emailing-domain.service';
import { StorageDriverType } from 'src/engine/core-modules/file-storage/interfaces/file-storage.interface';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { buildConnectedAccountUsableByCallerWhere } from 'src/engine/metadata-modules/connected-account/utils/build-connected-account-usable-by-caller-where.util';
import { MESSAGE_CHANNEL_DELETED_EVENT } from 'src/engine/metadata-modules/message-channel/constants/message-channel-deleted.constant';
import { CreateEmailGroupChannelOutput } from 'src/engine/metadata-modules/message-channel/dtos/create-email-group-channel.output';
import { MessageChannelDTO } from 'src/engine/metadata-modules/message-channel/dtos/message-channel.dto';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import {
  MessageChannelException,
  MessageChannelExceptionCode,
} from 'src/engine/metadata-modules/message-channel/message-channel.exception';
import { type MessageChannelDeletedEvent } from 'src/engine/metadata-modules/message-channel/types/message-channel-deleted.type';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { INBOUND_EMAIL_LOCAL_PART_PREFIX } from 'src/modules/messaging/message-import-manager/drivers/inbound-email/constants/inbound-email-local-part-prefix.constant';
import { INBOUND_EMAIL_LOCAL_PART_RANDOM_BYTES } from 'src/modules/messaging/message-import-manager/drivers/inbound-email/constants/inbound-email-local-part-random-bytes.constant';
import { MessageChannelSyncStatusService } from 'src/modules/messaging/common/services/message-channel-sync-status.service';

@Injectable()
export class MessageChannelMetadataService {
  constructor(
    @InjectRepository(MessageChannelEntity)
    private readonly repository: Repository<MessageChannelEntity>,
    private readonly connectedAccountMetadataService: ConnectedAccountMetadataService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly emailingDomainService: EmailingDomainService,
    private readonly workspaceEventEmitter: WorkspaceEventEmitter,
    private readonly channelVisibilityRuleSyncSchedulerService: ChannelVisibilityRuleSyncSchedulerService,
    private readonly messageChannelSyncStatusService: MessageChannelSyncStatusService,
  ) {}

  async getImportProgress({
    messageChannelId,
    workspaceId,
  }: {
    messageChannelId: string;
    workspaceId: string;
  }): Promise<number | null> {
    return this.messageChannelSyncStatusService.getImportProgress({
      messageChannelId,
      workspaceId,
    });
  }

  async findAll(workspaceId: string): Promise<MessageChannelDTO[]> {
    return this.repository.find({ where: { workspaceId } });
  }

  async findByUserWorkspaceId({
    userWorkspaceId,
    workspaceId,
  }: {
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<MessageChannelDTO[]> {
    const userAccountIds =
      await this.connectedAccountMetadataService.getUserConnectedAccountIds({
        userWorkspaceId,
        workspaceId,
      });

    const sharedAccountIds =
      await this.connectedAccountMetadataService.getWorkspaceSharedConnectedAccountIds(
        { workspaceId },
      );

    return this.findByConnectedAccountIds({
      connectedAccountIds: [
        ...new Set([...userAccountIds, ...sharedAccountIds]),
      ],
      workspaceId,
    });
  }

  async findByConnectedAccountIdForUser({
    connectedAccountId,
    userWorkspaceId,
    workspaceId,
  }: {
    connectedAccountId: string;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<MessageChannelDTO[]> {
    await this.connectedAccountMetadataService.verifyUsableByCaller({
      id: connectedAccountId,
      userWorkspaceId,
      workspaceId,
    });

    return this.findByConnectedAccountId({ connectedAccountId, workspaceId });
  }

  async findByConnectedAccountId({
    connectedAccountId,
    workspaceId,
  }: {
    connectedAccountId: string;
    workspaceId: string;
  }): Promise<MessageChannelDTO[]> {
    return this.repository.find({
      where: { connectedAccountId, workspaceId },
    });
  }

  async findByConnectedAccountIds({
    connectedAccountIds,
    workspaceId,
  }: {
    connectedAccountIds: string[];
    workspaceId: string;
  }): Promise<MessageChannelDTO[]> {
    if (connectedAccountIds.length === 0) {
      return [];
    }

    return this.repository.find({
      where: { connectedAccountId: In(connectedAccountIds), workspaceId },
    });
  }

  async findById({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<MessageChannelDTO | null> {
    return this.repository.findOne({ where: { id, workspaceId } });
  }

  async verifyUsableByCaller({
    id,
    userWorkspaceId,
    workspaceId,
  }: {
    id: string;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<MessageChannelEntity> {
    const messageChannel = await this.findByIdOrThrow({ id, workspaceId });

    await this.connectedAccountMetadataService.verifyUsableByCaller({
      id: messageChannel.connectedAccountId,
      userWorkspaceId,
      workspaceId,
    });

    return messageChannel;
  }

  async verifyAdministrableByCaller({
    id,
    userWorkspaceId,
    workspaceId,
  }: {
    id: string;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<MessageChannelEntity> {
    const messageChannel = await this.findByIdOrThrow({ id, workspaceId });

    const connectedAccount =
      await this.connectedAccountMetadataService.findById({
        id: messageChannel.connectedAccountId,
        workspaceId,
      });

    if (!isDefined(connectedAccount)) {
      throw new MessageChannelException(
        `Connected account ${messageChannel.connectedAccountId} of message channel ${id} not found`,
        MessageChannelExceptionCode.MESSAGE_CHANNEL_NOT_FOUND,
      );
    }

    const isAdministrableByCaller =
      await this.connectedAccountMetadataService.isAdministrableByCaller({
        connectedAccount,
        userWorkspaceId,
      });

    if (!isAdministrableByCaller) {
      throw new MessageChannelException(
        `Message channel ${id} cannot be administered by user workspace ${userWorkspaceId}`,
        MessageChannelExceptionCode.MESSAGE_CHANNEL_OWNERSHIP_VIOLATION,
      );
    }

    return messageChannel;
  }

  private async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<MessageChannelEntity> {
    const messageChannel = await this.repository.findOne({
      where: { id, workspaceId },
    });

    if (!isDefined(messageChannel)) {
      throw new MessageChannelException(
        `Message channel ${id} not found`,
        MessageChannelExceptionCode.MESSAGE_CHANNEL_NOT_FOUND,
      );
    }

    return messageChannel;
  }

  async create(
    data: Partial<MessageChannelEntity> & {
      workspaceId: string;
      handle: string;
      connectedAccountId: string;
      visibility: MessageChannelVisibility;
      type: MessageChannelType;
      syncStage: MessageChannelSyncStage;
    },
  ): Promise<MessageChannelDTO> {
    const entity = this.repository.create(data);
    const savedEntity = await this.repository.save(entity);

    await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
      data.workspaceId,
    );

    return savedEntity;
  }

  async update({
    id,
    workspaceId,
    data,
  }: {
    id: string;
    workspaceId: string;
    data: Partial<MessageChannelEntity>;
  }): Promise<MessageChannelDTO> {
    await this.repository.update(
      { id, workspaceId },
      data as Record<string, unknown>,
    );

    if ('visibility' in data) {
      await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
        workspaceId,
      );
    }

    return this.repository.findOneOrFail({ where: { id, workspaceId } });
  }

  async createEmailGroupChannel({
    handle,
    displayName,
    userWorkspaceId,
    workspaceId,
  }: {
    handle: string;
    displayName?: string;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<CreateEmailGroupChannelOutput> {
    const inboundEmailDomain = this.twentyConfigService.get(
      'INBOUND_EMAIL_DOMAIN',
    );
    const emailingDomainDriver = this.twentyConfigService.get(
      'EMAILING_DOMAIN_DRIVER',
    );
    const isEmailingDomainInDemoMode =
      emailingDomainDriver === EmailingDomainDriver.LOG;

    const isInboundMessageStoreConfigured =
      emailingDomainDriver === EmailingDomainDriver.RESEND
        ? isNonEmptyString(this.twentyConfigService.get('RESEND_API_KEY'))
        : this.twentyConfigService.get('STORAGE_TYPE') ===
          StorageDriverType.S_3;

    if (
      !isEmailingDomainInDemoMode &&
      (!isNonEmptyString(inboundEmailDomain) ||
        !isInboundMessageStoreConfigured)
    ) {
      throw new MessageChannelException(
        'Email handles are not configured: INBOUND_EMAIL_DOMAIN must be set, plus S3 storage for the AWS_SES driver or RESEND_API_KEY for the RESEND driver',
        MessageChannelExceptionCode.EMAIL_GROUP_NOT_CONFIGURED,
      );
    }

    const sendDomain = getDomainFromEmail(handle)?.toLowerCase();

    if (isNonEmptyString(sendDomain)) {
      await this.emailingDomainService.ensureEmailingDomain(
        sendDomain,
        workspaceId,
      );
    }

    const localPart =
      INBOUND_EMAIL_LOCAL_PART_PREFIX +
      randomBytes(INBOUND_EMAIL_LOCAL_PART_RANDOM_BYTES).toString('hex');

    const forwardingDomain = isNonEmptyString(inboundEmailDomain)
      ? inboundEmailDomain
      : 'demo.invalid';

    const forwardingAddress = `${localPart}@${forwardingDomain}`;

    const connectedAccount = await this.connectedAccountMetadataService.create({
      workspaceId,
      handle,
      provider: ConnectedAccountProvider.EMAIL_GROUP,
      userWorkspaceId,
      accessToken: null,
      refreshToken: null,
      scope: 'WORKSPACE',
    });

    const trimmedDisplayName = displayName?.trim();

    const messageChannel = await this.create({
      workspaceId,
      handle: forwardingAddress,
      displayName: isNonEmptyString(trimmedDisplayName)
        ? trimmedDisplayName
        : null,
      connectedAccountId: connectedAccount.id,
      type: MessageChannelType.EMAIL_GROUP,
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
      syncStage: MessageChannelSyncStage.MESSAGE_LIST_FETCH_PENDING,
      syncStatus: MessageChannelSyncStatus.ACTIVE,
      isSyncEnabled: true,
      isContactAutoCreationEnabled: true,
      contactAutoCreationPolicy:
        MessageChannelContactAutoCreationPolicy.SENT_AND_RECEIVED,
      excludeGroupEmails: false,
      excludeNonProfessionalEmails: false,
      pendingGroupEmailsAction: MessageChannelPendingGroupEmailsAction.NONE,
    });

    return { messageChannel, forwardingAddress };
  }

  async findCampaignChannel({
    fromAddress,
    userWorkspaceId,
    workspaceId,
  }: {
    fromAddress: string;
    userWorkspaceId?: string | null;
    workspaceId: string;
  }): Promise<MessageChannelEntity | null> {
    const emailGroupChannel = await this.repository.findOne({
      where: {
        workspaceId,
        type: MessageChannelType.EMAIL_GROUP,
        connectedAccount: { handle: fromAddress },
      },
      relations: { connectedAccount: true },
    });

    if (isDefined(emailGroupChannel)) {
      return emailGroupChannel;
    }

    const baseWhere = { handle: fromAddress, archivedAt: IsNull() };

    const inboxChannels = await this.repository.find({
      where: {
        workspaceId,
        type: MessageChannelType.EMAIL,
        connectedAccount: isDefined(userWorkspaceId)
          ? buildConnectedAccountUsableByCallerWhere({
              baseWhere,
              userWorkspaceId,
            })
          : { ...baseWhere, scope: 'WORKSPACE' },
      },
      relations: { connectedAccount: true },
    });

    return (
      inboxChannels.find(({ connectedAccount }) =>
        canConnectedAccountPerformEmailOperation({
          connectedAccount,
          operation: EmailOperation.SEND,
        }),
      ) ?? null
    );
  }

  async isInboxOfAnotherMember({
    handle,
    userWorkspaceId,
    workspaceId,
  }: {
    handle: string;
    userWorkspaceId?: string | null;
    workspaceId: string;
  }): Promise<boolean> {
    return this.repository.exists({
      where: {
        workspaceId,
        type: MessageChannelType.EMAIL,
        connectedAccount: {
          handle,
          scope: 'USER',
          userWorkspaceId: Not(userWorkspaceId ?? IsNull()),
          archivedAt: IsNull(),
        },
      },
    });
  }

  async getOrCreateCampaignChannel({
    fromAddress,
    userWorkspaceId,
    workspaceId,
  }: {
    fromAddress: string;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<MessageChannelDTO> {
    const existingChannel = await this.findCampaignChannel({
      fromAddress,
      userWorkspaceId,
      workspaceId,
    });

    if (existingChannel) {
      return existingChannel;
    }

    const { messageChannel } = await this.createEmailGroupChannel({
      handle: fromAddress,
      userWorkspaceId,
      workspaceId,
    });

    return messageChannel;
  }

  async delete({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<MessageChannelDTO> {
    const messageChannel = await this.repository.findOneOrFail({
      where: { id, workspaceId },
    });

    await this.repository.delete({ id, workspaceId });

    await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
      workspaceId,
    );

    this.workspaceEventEmitter.emitCustomBatchEvent<MessageChannelDeletedEvent>(
      MESSAGE_CHANNEL_DELETED_EVENT,
      [{ messageChannelId: id }],
      workspaceId,
    );

    return messageChannel;
  }

  async updateEmailGroupChannel({
    id,
    displayName,
    userWorkspaceId,
    workspaceId,
  }: {
    id: string;
    displayName?: string | null;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<MessageChannelDTO> {
    const messageChannel = await this.verifyAdministrableByCaller({
      id,
      userWorkspaceId,
      workspaceId,
    });

    if (messageChannel.type !== MessageChannelType.EMAIL_GROUP) {
      throw new MessageChannelException(
        `Message channel ${id} is not an email group`,
        MessageChannelExceptionCode.INVALID_MESSAGE_CHANNEL_INPUT,
      );
    }

    // An omitted displayName leaves the current one untouched; an explicit null clears it
    if (displayName === undefined) {
      return messageChannel;
    }

    const trimmedDisplayName = displayName?.trim();

    return this.update({
      id,
      workspaceId,
      data: {
        displayName: isNonEmptyString(trimmedDisplayName)
          ? trimmedDisplayName
          : null,
      },
    });
  }

  async deleteEmailGroupChannel({
    id,
    userWorkspaceId,
    workspaceId,
  }: {
    id: string;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<MessageChannelDTO> {
    const messageChannel = await this.verifyAdministrableByCaller({
      id,
      userWorkspaceId,
      workspaceId,
    });

    if (messageChannel.type !== MessageChannelType.EMAIL_GROUP) {
      throw new MessageChannelException(
        `Message channel ${id} is not an email group`,
        MessageChannelExceptionCode.INVALID_MESSAGE_CHANNEL_INPUT,
      );
    }

    await this.emailingDomainService.validateNoCampaignSendingOrThrow(
      workspaceId,
    );

    const connectedAccount =
      await this.connectedAccountMetadataService.findById({
        id: messageChannel.connectedAccountId,
        workspaceId,
      });
    const sendDomain = getDomainFromEmail(
      connectedAccount?.handle ?? '',
    )?.toLowerCase();

    await this.connectedAccountMetadataService.delete({
      id: messageChannel.connectedAccountId,
      workspaceId,
    });

    if (
      isNonEmptyString(sendDomain) &&
      !(await this.hasEmailGroupChannelForDomain(workspaceId, sendDomain))
    ) {
      await this.emailingDomainService.deleteEmailingDomainByDomainIfExists(
        workspaceId,
        sendDomain,
      );
    }

    return messageChannel;
  }

  private async hasEmailGroupChannelForDomain(
    workspaceId: string,
    domain: string,
  ): Promise<boolean> {
    const emailGroupChannels = await this.repository.find({
      where: { workspaceId, type: MessageChannelType.EMAIL_GROUP },
      relations: { connectedAccount: true },
    });

    return emailGroupChannels.some(
      (channel) =>
        isDefined(channel.connectedAccount) &&
        getDomainFromEmail(channel.connectedAccount.handle)?.toLowerCase() ===
          domain,
    );
  }
}
