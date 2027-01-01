import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type MessagingProviderConversationStyle } from 'twenty-shared/application';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { MessageParticipantRole } from 'twenty-shared/types';
import { isNonEmptyString } from '@sniptt/guards';
import { escapeForIlike, isDefined } from 'twenty-shared/utils';
import { In, IsNull, type Repository } from 'typeorm';

import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { TIMELINE_THREADS_DEFAULT_PAGE_SIZE } from 'src/engine/core-modules/messaging/constants/messaging.constants';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type TimelineThreadChannelFilterInput } from 'src/engine/core-modules/messaging/dtos/timeline-thread-channel-filter.input';
import { type TimelineThreadChannelDTO } from 'src/engine/core-modules/messaging/dtos/timeline-thread-channel.dto';
import { type TimelineThreadDTO } from 'src/engine/core-modules/messaging/dtos/timeline-thread.dto';
import { getTimelineThreadPreview } from 'src/engine/core-modules/messaging/utils/get-timeline-thread-preview.util';
import { toAliasedColumns } from 'src/engine/core-modules/messaging/utils/to-aliased-columns.util';
import { type TargetFilter } from 'src/engine/core-modules/target/utils/get-target-field-name-for-object-record.util';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { type WorkspaceSelectQueryBuilder } from 'src/engine/twenty-orm/query-builder/workspace-select-query-builder';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';
import { type MessageThreadWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-thread.workspace-entity';
import { type MessageWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message.workspace-entity';

type TimelineMessageThread = Omit<
  TimelineThreadDTO,
  | 'firstParticipant'
  | 'lastTwoParticipants'
  | 'participantCount'
  | 'read'
  | 'channel'
>;

@Injectable()
export class TimelineMessagingService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly fileUrlService: FileUrlService,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
  ) {}

  public async getAndCountMessageThreads({
    personIds,
    offset,
    pageSize,
    targetFilter,
    messageChannelIds,
  }: {
    personIds: string[];
    offset: number;
    pageSize: number;
    targetFilter?: TargetFilter;
    messageChannelIds?: string[];
  }): Promise<{
    messageThreads: TimelineMessageThread[];
    totalNumberOfThreads: number;
  }> {
    if (isDefined(messageChannelIds) && messageChannelIds.length === 0) {
      return { messageThreads: [], totalNumberOfThreads: 0 };
    }

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const messageThreadRepository =
        this.workspaceOrmManager.getRepository<MessageThreadWorkspaceEntity>(
          'messageThread',
        );

      if (!(await this.canReadThreadsAndMessages())) {
        return { messageThreads: [], totalNumberOfThreads: 0 };
      }

      const totalQueryBuilder = messageThreadRepository
        .createQueryBuilder('messageThread')
        .select(['id'])
        .innerJoin('messageThread.messages', 'messages')
        .groupBy('messageThread.id');
      const threadIdsQueryBuilder = messageThreadRepository
        .createQueryBuilder('messageThread')
        .select('messageThread.id', 'id')
        .addSelect('MAX(messages.receivedAt)', 'max_received_at')
        .innerJoin('messageThread.messages', 'messages')
        .groupBy('messageThread.id')
        .orderBy('max_received_at', 'DESC')
        .offset(offset)
        .limit(pageSize);

      for (const queryBuilder of [totalQueryBuilder, threadIdsQueryBuilder]) {
        this.applyRecordFilter(queryBuilder, { targetFilter, personIds });

        if (isDefined(messageChannelIds)) {
          queryBuilder.andWhere(
            queryBuilder.addRelationExistsFilter({
              relationFieldName: 'messages',
              applyWhere: (messageQueryBuilder) => {
                messageQueryBuilder.where(
                  messageQueryBuilder.addRelationExistsFilter({
                    relationFieldName: 'messageChannelMessageAssociations',
                    applyWhere: (associationQueryBuilder) => {
                      associationQueryBuilder.where(
                        `${associationQueryBuilder.alias}.messageChannelId IN (:...messageChannelIds)`,
                        { messageChannelIds },
                      );
                    },
                  }),
                );
              },
            }),
          );
        }
      }

      const totalNumberOfThreads = await totalQueryBuilder.getCount();
      const threadIdsQuery = await threadIdsQueryBuilder.getRawMany<{
        id: string;
      }>();

      return {
        messageThreads: await this.findMessageThreadsByIds(
          threadIdsQuery.map((thread) => thread.id),
        ),
        totalNumberOfThreads,
      };
    }, getWorkspaceAuthContext());
  }

  public async searchMessageThreads({
    searchInput,
    messageChannelIds,
    recordFilter,
    excludedMessageThreadIds = [],
  }: {
    searchInput: string;
    messageChannelIds?: string[];
    recordFilter?: { targetFilter?: TargetFilter; personIds: string[] };
    excludedMessageThreadIds?: string[];
  }): Promise<TimelineMessageThread[]> {
    const searchWords = searchInput
      .trim()
      .split(/\s+/)
      .filter(isNonEmptyString);

    if (
      searchWords.length === 0 ||
      (isDefined(messageChannelIds) && messageChannelIds.length === 0)
    ) {
      return [];
    }

    if (
      isDefined(recordFilter) &&
      !isDefined(recordFilter.targetFilter) &&
      recordFilter.personIds.length === 0
    ) {
      return [];
    }

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const messageThreadRepository =
        this.workspaceOrmManager.getRepository<MessageThreadWorkspaceEntity>(
          'messageThread',
        );

      if (!(await this.canReadThreadsAndMessages())) {
        return [];
      }

      const queryBuilder = messageThreadRepository
        .createQueryBuilder('messageThread')
        .select('messageThread.id', 'id')
        .addSelect('MAX(messages.receivedAt)', 'max_received_at')
        .innerJoin('messageThread.messages', 'messages');

      if (isDefined(messageChannelIds)) {
        this.applyMessageChannelFilter({
          queryBuilder,
          messageChannelIds,
          messageAlias: 'messages',
        });
      }

      searchWords.forEach((searchWord, index) => {
        const parameterName = `searchWord${index}`;

        queryBuilder.andWhereReadingUnreadableColumnsAsNull({
          condition: `messages.subject ILIKE :${parameterName}`,
          parameters: {
            [parameterName]: `%${escapeForIlike(searchWord)}%`,
          },
        });
      });

      if (isDefined(recordFilter)) {
        this.applyRecordFilter(queryBuilder, recordFilter);
      }

      if (excludedMessageThreadIds.length > 0) {
        queryBuilder.andWhere(
          'messageThread.id NOT IN (:...excludedMessageThreadIds)',
          { excludedMessageThreadIds },
        );
      }

      const threadIdsQuery = await queryBuilder
        .groupBy('messageThread.id')
        .orderBy('max_received_at', 'DESC')
        .limit(TIMELINE_THREADS_DEFAULT_PAGE_SIZE)
        .getRawMany<{ id: string }>();

      return this.findMessageThreadsByIds(
        threadIdsQuery.map((thread) => thread.id),
      );
    }, getWorkspaceAuthContext());
  }

  public async findOwnedMessageChannelIds({
    userWorkspaceId,
    workspaceId,
  }: {
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<string[]> {
    const messageChannels = await this.messageChannelRepository.find({
      where: { workspaceId, connectedAccount: { userWorkspaceId } },
      select: { id: true },
    });

    return messageChannels.map((messageChannel) => messageChannel.id);
  }

  public async findMessageChannelIdsMatchingChannel({
    workspaceId,
    channel,
  }: {
    workspaceId: string;
    channel: TimelineThreadChannelFilterInput;
  }): Promise<string[]> {
    const connectedAccounts = await this.connectedAccountRepository.find({
      where: {
        workspaceId,
        provider: channel.provider,
        applicationId: channel.applicationId ?? IsNull(),
      },
      select: { id: true },
    });

    if (connectedAccounts.length === 0) {
      return [];
    }

    const messageChannels = await this.messageChannelRepository.find({
      where: {
        workspaceId,
        type: channel.type,
        connectedAccountId: In(
          connectedAccounts.map((connectedAccount) => connectedAccount.id),
        ),
      },
      select: { id: true },
    });

    return messageChannels.map((messageChannel) => messageChannel.id);
  }

  public async getRecordThreadChannels({
    workspaceId,
    objectNameSingular,
    recordId,
    personIds,
    targetFilter,
  }: {
    workspaceId: string;
    objectNameSingular: string;
    recordId: string;
    personIds: string[];
    targetFilter?: TargetFilter;
  }): Promise<TimelineThreadChannelDTO[]> {
    const authContext = getWorkspaceAuthContext();

    const recordPermissions =
      await this.recordPermissionsReadService.findRecordsPermissions({
        authContext,
        objectNameSingular,
        recordIds: [recordId],
      });

    if (!recordPermissions.get(recordId)?.canRead) {
      return [];
    }

    const messageChannelIds =
      await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
        const messageThreadRepository =
          this.workspaceOrmManager.getRepository<MessageThreadWorkspaceEntity>(
            'messageThread',
          );

        if (!(await this.canReadThreadsAndMessages())) {
          return [];
        }

        const queryBuilder = messageThreadRepository
          .createQueryBuilder('messageThread')
          .select(
            'messageChannelMessageAssociations.messageChannelId',
            'messageChannelId',
          )
          .innerJoin('messageThread.messages', 'messages')
          .innerJoin(
            'messages.messageChannelMessageAssociations',
            'messageChannelMessageAssociations',
          );

        this.applyRecordFilter(queryBuilder, { targetFilter, personIds });

        const rows = await queryBuilder
          .groupBy('messageChannelMessageAssociations.messageChannelId')
          .getRawMany<{
            messageChannelId: string;
          }>();

        return rows.map((row) => row.messageChannelId);
      }, authContext);

    if (messageChannelIds.length === 0) {
      return [];
    }

    const channelByMessageChannelId = await this.findChannelByMessageChannelId({
      workspaceId,
      messageChannelIds,
    });

    const channelByKey = new Map<string, TimelineThreadChannelDTO>();

    for (const channel of channelByMessageChannelId.values()) {
      channelByKey.set(
        `${channel.type}:${channel.provider}:${channel.applicationId ?? ''}`,
        channel,
      );
    }

    return [...channelByKey.values()];
  }

  private async canReadThreadsAndMessages(): Promise<boolean> {
    const [canReadThreads, canReadMessages] = await Promise.all(
      ['messageThread', 'message'].map((objectNameSingular) =>
        this.workspaceOrmManager
          .getRepository(objectNameSingular)
          .canReadSomeRecords(),
      ),
    );

    return canReadThreads && canReadMessages;
  }

  private applyMessageChannelFilter({
    queryBuilder,
    messageChannelIds,
    messageAlias,
  }: {
    queryBuilder: WorkspaceSelectQueryBuilder;
    messageChannelIds: string[];
    messageAlias: string;
  }): void {
    queryBuilder
      .innerJoin(
        `${messageAlias}.messageChannelMessageAssociations`,
        'messageChannelMessageAssociations',
      )
      .andWhere(
        'messageChannelMessageAssociations.messageChannelId IN (:...messageChannelIds)',
        { messageChannelIds },
      );
  }

  private applyRecordFilter(
    queryBuilder: WorkspaceSelectQueryBuilder,
    {
      targetFilter,
      personIds,
    }: { targetFilter?: TargetFilter; personIds: string[] },
  ): void {
    if (isDefined(targetFilter)) {
      queryBuilder
        .innerJoin('messageThread.messageThreadTargets', 'messageThreadTargets')
        .andWhere(
          `messageThreadTargets.${targetFilter.fieldName} = :targetRecordId`,
          { targetRecordId: targetFilter.recordId },
        );

      return;
    }

    queryBuilder
      .innerJoin('messages.messageParticipants', 'messageParticipants')
      .andWhere('messageParticipants.personId IN (:...personIds)', {
        personIds,
      });
  }

  private async findMessageThreadsByIds(
    messageThreadIds: string[],
  ): Promise<TimelineMessageThread[]> {
    if (messageThreadIds.length === 0) {
      return [];
    }

    const messageRepository =
      this.workspaceOrmManager.getRepository<MessageWorkspaceEntity>('message');

    const messageSelect = await messageRepository.findReadableColumnsSelect();
    const messages = (
      await messageRepository.find({
        select: messageSelect,
        where: {
          messageThreadId: In(messageThreadIds),
        },
        order: {
          receivedAt: 'DESC',
        },
      })
    ).map((message) => ({
      ...message,
      subject: isDefined(messageSelect.subject)
        ? message.subject
        : FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      text: isDefined(messageSelect.text)
        ? message.text
        : FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
    }));

    return messageThreadIds.flatMap((messageThreadId) => {
      const threadMessages = messages.filter(
        (message) => message.messageThreadId === messageThreadId,
      );

      if (threadMessages.length === 0) {
        return [];
      }

      const lastMessage = threadMessages[0];

      return [
        {
          id: messageThreadId,
          ...getTimelineThreadPreview({ messagesFromNewest: threadMessages }),
          lastMessageReceivedAt: lastMessage.receivedAt ?? new Date(),
          numberOfMessagesInThread: threadMessages.length,
          lastMessageIsDraft: lastMessage.isDraft ?? false,
        },
      ];
    });
  }

  public async getThreadParticipantsByThreadId({
    messageThreadIds,
    workspaceId,
  }: {
    messageThreadIds: string[];
    workspaceId: string;
  }): Promise<{
    [key: string]: MessageParticipantWorkspaceEntity[];
  }> {
    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const messageParticipantRepository =
        this.workspaceOrmManager.getRepository<MessageParticipantWorkspaceEntity>(
          'messageParticipant',
        );

      const [
        [canReadParticipants, participantSelect],
        [canReadPeople, personSelect],
        [canReadWorkspaceMembers, workspaceMemberSelect],
      ] = await Promise.all(
        ['messageParticipant', 'person', 'workspaceMember'].map(
          (objectNameSingular) => {
            const repository =
              this.workspaceOrmManager.getRepository(objectNameSingular);

            return Promise.all([
              repository.canReadSomeRecords(),
              repository.findReadableColumnsSelect(),
            ]);
          },
        ),
      );

      if (!canReadParticipants) {
        return {};
      }

      const threadParticipantsQueryBuilder = messageParticipantRepository
        .createQueryBuilder()
        .select(Object.keys(participantSelect))
        .addSelect('message.messageThreadId')
        .addSelect('message.receivedAt')
        .innerJoin('messageParticipant.message', 'message')
        .where('message.messageThreadId = ANY(:messageThreadIds)', {
          messageThreadIds,
        })
        .andWhere('messageParticipant.role = :role', {
          role: MessageParticipantRole.FROM,
        })
        .orderBy('message.messageThreadId')
        .distinctOn(['message.messageThreadId', 'messageParticipant.handle']);

      if (canReadPeople && isDefined(participantSelect.personId)) {
        threadParticipantsQueryBuilder.leftJoin(
          'messageParticipant.person',
          'person',
        );
        toAliasedColumns({
          alias: 'person',
          columnsSelect: personSelect,
        }).forEach((column) =>
          threadParticipantsQueryBuilder.addSelect(column),
        );
      }

      if (
        canReadWorkspaceMembers &&
        isDefined(participantSelect.workspaceMemberId)
      ) {
        threadParticipantsQueryBuilder.leftJoin(
          'messageParticipant.workspaceMember',
          'workspaceMember',
        );
        toAliasedColumns({
          alias: 'workspaceMember',
          columnsSelect: workspaceMemberSelect,
        }).forEach((column) =>
          threadParticipantsQueryBuilder.addSelect(column),
        );
      }

      const threadParticipants =
        await threadParticipantsQueryBuilder.getMany<MessageParticipantWorkspaceEntity>();

      const orderedThreadParticipants = threadParticipants.sort(
        (a, b) =>
          (a.message.receivedAt ?? new Date()).getTime() -
          (b.message.receivedAt ?? new Date()).getTime(),
      );

      const threadParticipantPromises = orderedThreadParticipants.map(
        async (threadParticipant) => {
          const personAvatarFileUrl =
            await this.fileUrlService.signFirstFilesFieldFileUrl({
              filesFieldValue: threadParticipant.person?.avatarFile,
              workspaceId,
            });

          return {
            ...threadParticipant,
            role: MessageParticipantRole.FROM,
            person: {
              id: threadParticipant.person?.id,
              name: {
                //oxlint-disable-next-line
                //@ts-ignore
                firstName: threadParticipant.person?.nameFirstName,
                //oxlint-disable-next-line
                //@ts-ignore
                lastName: threadParticipant.person?.nameLastName,
              },
              avatarUrl:
                personAvatarFileUrl || threadParticipant.person?.avatarUrl,
            },
            workspaceMember: {
              id: threadParticipant.workspaceMember?.id,
              name: {
                //oxlint-disable-next-line
                //@ts-ignore
                firstName: threadParticipant.workspaceMember?.nameFirstName,
                //oxlint-disable-next-line
                //@ts-ignore
                lastName: threadParticipant.workspaceMember?.nameLastName,
              },
              avatarUrl: threadParticipant.workspaceMember?.avatarUrl,
            },
          };
        },
      );

      const threadParticipantsWithCompositeFields = await Promise.all(
        threadParticipantPromises,
      );

      return threadParticipantsWithCompositeFields.reduce(
        (threadParticipantsAcc, threadParticipant) => {
          if (!threadParticipant.message.messageThreadId) {
            return threadParticipantsAcc;
          }

          if (
            // @ts-expect-error legacy noImplicitAny
            !threadParticipantsAcc[threadParticipant.message.messageThreadId]
          ) {
            // @ts-expect-error legacy noImplicitAny
            threadParticipantsAcc[threadParticipant.message.messageThreadId] =
              [];
          }

          // @ts-expect-error legacy noImplicitAny
          threadParticipantsAcc[threadParticipant.message.messageThreadId].push(
            threadParticipant,
          );

          return threadParticipantsAcc;
        },
        {},
      );
    }, getWorkspaceAuthContext());
  }

  public async getMessageThreadChannel({
    messageThreadId,
    workspaceId,
  }: {
    messageThreadId: string;
    workspaceId: string;
  }): Promise<TimelineThreadChannelDTO | null> {
    const recordsPermissions =
      await this.recordPermissionsReadService.findRecordsPermissions({
        authContext: getWorkspaceAuthContext(),
        objectNameSingular: 'messageThread',
        recordIds: [messageThreadId],
      });

    if (!recordsPermissions.get(messageThreadId)?.canRead) {
      return null;
    }

    const threadChannelByThreadId = await this.getThreadChannelByThreadId({
      messageThreadIds: [messageThreadId],
      workspaceId,
    });

    return threadChannelByThreadId[messageThreadId] ?? null;
  }

  private async findConversationStyleByMessagingProviderUniversalIdentifier({
    workspaceId,
    messagingProviderUniversalIdentifiers,
  }: {
    workspaceId: string;
    messagingProviderUniversalIdentifiers: string[];
  }): Promise<Map<string, MessagingProviderConversationStyle | null>> {
    if (messagingProviderUniversalIdentifiers.length === 0) {
      return new Map();
    }

    const { flatMessagingProviderMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatMessagingProviderMaps',
      ]);

    return new Map(
      messagingProviderUniversalIdentifiers.map((universalIdentifier) => [
        universalIdentifier,
        flatMessagingProviderMaps.byUniversalIdentifier[universalIdentifier]
          ?.conversationStyle ?? null,
      ]),
    );
  }

  private async findChannelByMessageChannelId({
    workspaceId,
    messageChannelIds,
  }: {
    workspaceId: string;
    messageChannelIds: string[];
  }): Promise<Map<string, TimelineThreadChannelDTO>> {
    const messageChannels = await this.messageChannelRepository.find({
      where: { id: In(messageChannelIds), workspaceId },
      select: {
        id: true,
        connectedAccountId: true,
        type: true,
        messagingProviderUniversalIdentifier: true,
      },
    });

    const connectedAccounts = await this.connectedAccountRepository.find({
      where: {
        id: In([
          ...new Set(
            messageChannels.map((channel) => channel.connectedAccountId),
          ),
        ]),
        workspaceId,
      },
      select: { id: true, provider: true, applicationId: true },
    });

    return this.buildChannelByMessageChannelId({
      workspaceId,
      messageChannels,
      connectedAccounts,
    });
  }

  private async buildChannelByMessageChannelId({
    workspaceId,
    messageChannels,
    connectedAccounts,
  }: {
    workspaceId: string;
    messageChannels: Pick<
      MessageChannelEntity,
      | 'id'
      | 'type'
      | 'connectedAccountId'
      | 'messagingProviderUniversalIdentifier'
    >[];
    connectedAccounts: Pick<
      ConnectedAccountEntity,
      'id' | 'provider' | 'applicationId'
    >[];
  }): Promise<Map<string, TimelineThreadChannelDTO>> {
    const conversationStyleByMessagingProviderUniversalIdentifier =
      await this.findConversationStyleByMessagingProviderUniversalIdentifier({
        workspaceId,
        messagingProviderUniversalIdentifiers: messageChannels
          .map((channel) => channel.messagingProviderUniversalIdentifier)
          .filter(isDefined),
      });

    const connectedAccountById = new Map(
      connectedAccounts.map((account) => [account.id, account]),
    );

    return new Map<string, TimelineThreadChannelDTO>(
      messageChannels.flatMap((channel) => {
        const connectedAccount = connectedAccountById.get(
          channel.connectedAccountId,
        );

        if (!isDefined(connectedAccount)) {
          return [];
        }

        const conversationStyle = isDefined(
          channel.messagingProviderUniversalIdentifier,
        )
          ? (conversationStyleByMessagingProviderUniversalIdentifier.get(
              channel.messagingProviderUniversalIdentifier,
            ) ?? null)
          : null;

        return [
          [
            channel.id,
            {
              type: channel.type,
              provider: connectedAccount.provider,
              applicationId: connectedAccount.applicationId ?? null,
              conversationStyle,
            },
          ],
        ];
      }),
    );
  }

  public async getThreadChannelByThreadId({
    messageThreadIds,
    workspaceId,
  }: {
    messageThreadIds: string[];
    workspaceId: string;
  }): Promise<Record<string, TimelineThreadChannelDTO>> {
    const threadChannelRows =
      await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
        if (!(await this.canReadThreadsAndMessages())) {
          return [];
        }

        return this.workspaceOrmManager
          .getRepository<MessageThreadWorkspaceEntity>('messageThread')
          .createQueryBuilder('messageThread')
          .select('messageThread.id', 'messageThreadId')
          .addSelect(
            'messageChannelMessageAssociations.messageChannelId',
            'messageChannelId',
          )
          .innerJoin('messageThread.messages', 'messages')
          .innerJoin(
            'messages.messageChannelMessageAssociations',
            'messageChannelMessageAssociations',
          )
          .where('messageThread.id = ANY(:messageThreadIds)', {
            messageThreadIds,
          })
          .orderBy('messageChannelMessageAssociations.messageChannelId')
          .getRawMany<{ messageThreadId: string; messageChannelId: string }>();
      }, getWorkspaceAuthContext());

    if (threadChannelRows.length === 0) {
      return {};
    }

    const channelByMessageChannelId = await this.findChannelByMessageChannelId({
      workspaceId,
      messageChannelIds: [
        ...new Set(threadChannelRows.map((row) => row.messageChannelId)),
      ],
    });

    const threadChannelByThreadId: Record<string, TimelineThreadChannelDTO> =
      {};

    for (const { messageThreadId, messageChannelId } of threadChannelRows) {
      const channel = channelByMessageChannelId.get(messageChannelId);

      if (
        isDefined(channel) &&
        !isDefined(threadChannelByThreadId[messageThreadId])
      ) {
        threadChannelByThreadId[messageThreadId] = channel;
      }
    }

    return threadChannelByThreadId;
  }
}
