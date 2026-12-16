import { Injectable, Logger } from '@nestjs/common';

import chunk from 'lodash.chunk';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';
import { v4 } from 'uuid';

import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type MessageChannelMessageAssociationWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-channel-message-association.workspace-entity';
import { type MessageThreadWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-thread.workspace-entity';
import { type MessageWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message.workspace-entity';
import { type MessageWithParticipants } from 'src/modules/messaging/message-import-manager/types/message.type';

type MessageToRefresh = Pick<
  MessageWorkspaceEntity,
  'id' | 'subject' | 'receivedAt' | 'text' | 'isDraft'
>;

type MessageChannelMessageAssociationSource = Partial<
  Pick<
    MessageChannelMessageAssociationWorkspaceEntity,
    'accountOwnerId' | 'handle'
  >
>;

type MessageAccumulator = {
  existingMessageInDB?: MessageWorkspaceEntity;
  existingThreadInDB?: Pick<MessageThreadWorkspaceEntity, 'id'>;
  existingMessageChannelMessageAssociationInDB?: MessageChannelMessageAssociationWorkspaceEntity;
  messageToCreate?: Pick<
    MessageWorkspaceEntity,
    | 'id'
    | 'headerMessageId'
    | 'subject'
    | 'receivedAt'
    | 'text'
    | 'messageThreadId'
    | 'isDraft'
  > &
    Partial<Pick<MessageWorkspaceEntity, 'createdBy' | 'isEdited'>>;
  sentDraftToRefresh?: MessageToRefresh;
  editedMessageToRefresh?: Pick<MessageWorkspaceEntity, 'id' | 'text'>;
  threadToCreate?: Pick<MessageThreadWorkspaceEntity, 'id' | 'subject'> &
    Partial<Pick<MessageThreadWorkspaceEntity, 'createdBy'>>;
  messageChannelMessageAssociationToCreate?: Pick<
    MessageChannelMessageAssociationWorkspaceEntity,
    | 'id'
    | 'messageChannelId'
    | 'messageId'
    | 'messageExternalId'
    | 'messageThreadExternalId'
    | 'direction'
  > &
    MessageChannelMessageAssociationSource &
    Partial<Pick<MessageChannelMessageAssociationWorkspaceEntity, 'createdBy'>>;
};
@Injectable()
export class MessagingMessageService {
  private readonly logger = new Logger(MessagingMessageService.name);

  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  public async saveMessagesWithinTransaction({
    messages,
    messageChannelId,
    transactionScope,
    workspaceId,
    associationSource,
    createdBy,
  }: {
    messages: MessageWithParticipants[];
    messageChannelId: string;
    transactionScope: WorkspaceTransactionScope;
    workspaceId: string;
    associationSource: MessageChannelMessageAssociationSource;
    // stamped on the records this call creates, never on existing ones
    createdBy?: ActorMetadata;
  }): Promise<{
    createdMessages: Partial<MessageWorkspaceEntity>[];
    refetchedMessageChannelMessageAssociationIds: string[];
    sentDraftMessageIds: string[];
    messageExternalIdsAndIdsMap: Map<string, string>;
    messageExternalIdToMessageChannelMessageAssociationIdMap: Map<
      string,
      string
    >;
    messageExternalIdToMessageThreadIdMap: Map<string, string>;
  }> {
    const authContext = buildSystemAuthContext(workspaceId);
    const refetchedMessageChannelMessageAssociationIds: string[] = [];
    const canStoreEdits =
      messages.some((message) => message.isEdited) &&
      (await this.hasMessageIsEditedField(workspaceId));

    return this.workspaceOrmManager.executeInWorkspaceContext(
      async () => {
        const messageChannelMessageAssociationRepository =
          transactionScope.getRepositoryWithoutPermissionChecks<MessageChannelMessageAssociationWorkspaceEntity>(
            'messageChannelMessageAssociation',
          );

        const messageRepository =
          transactionScope.getRepositoryWithoutPermissionChecks<MessageWorkspaceEntity>(
            'message',
          );

        const messageThreadRepository =
          transactionScope.getRepositoryWithoutPermissionChecks<MessageThreadWorkspaceEntity>(
            'messageThread',
          );

        const messageAccumulatorMap = new Map<string, MessageAccumulator>();

        const existingMessagesInDB = await messageRepository.find({
          where: {
            headerMessageId: In(
              messages.map((message) => message.headerMessageId),
            ),
          },
        });

        const messageChannelMessageAssociationsReferencingMessageThread =
          await messageChannelMessageAssociationRepository.find({
            where: {
              messageThreadExternalId: In(
                messages.map((message) => message.messageThreadExternalId),
              ),
              messageChannelId,
            },
            relations: { message: true },
          });

        const existingMessageChannelMessageAssociations =
          await messageChannelMessageAssociationRepository.find({
            where: {
              messageId: In(existingMessagesInDB.map((message) => message.id)),
              messageChannelId,
            },
          });

        await this.enrichMessageAccumulatorWithExistingMessages(
          messages,
          messageAccumulatorMap,
          existingMessagesInDB,
          messageChannelMessageAssociationsReferencingMessageThread,
        );

        await this.enrichMessageAccumulatorWithExistingMessageThreadIds(
          messages,
          messageAccumulatorMap,
          messageChannelMessageAssociationsReferencingMessageThread,
          workspaceId,
        );

        await this.enrichMessageAccumulatorWithExistingMessageChannelMessageAssociations(
          messages,
          messageAccumulatorMap,
          [
            ...existingMessageChannelMessageAssociations,
            ...messageChannelMessageAssociationsReferencingMessageThread,
          ],
        );

        await this.enrichMessageAccumulatorWithMessageThreadToCreate(
          messages,
          messageAccumulatorMap,
          createdBy,
        );

        const associationToCreateByMessageId = new Map<
          string,
          NonNullable<
            MessageAccumulator['messageChannelMessageAssociationToCreate']
          >
        >();

        for (const message of messages) {
          const messageAccumulator = messageAccumulatorMap.get(
            message.externalId,
          );

          if (!isDefined(messageAccumulator)) {
            throw new Error(
              `Message accumulator should reference the message, this should never happen`,
            );
          }

          const messageThreadId =
            messageAccumulator.threadToCreate?.id ??
            messageAccumulator.existingThreadInDB?.id;

          if (!isDefined(messageThreadId)) {
            throw new Error(
              `Message thread id should be defined, either in the threadToCreate or existingThreadInDB`,
            );
          }

          const messageCreatedBy = message.createdBy ?? createdBy;

          let newOrExistingMessageId: string;

          if (!isDefined(messageAccumulator.existingMessageInDB)) {
            newOrExistingMessageId = v4();

            const messageToCreate = {
              id: newOrExistingMessageId,
              headerMessageId: message.headerMessageId,
              subject: message.subject,
              receivedAt: message.receivedAt,
              text: message.text,
              messageThreadId,
              isDraft: message.isDraft,
              ...(canStoreEdits && message.isEdited ? { isEdited: true } : {}),
              ...(isDefined(messageCreatedBy)
                ? { createdBy: messageCreatedBy }
                : {}),
            };

            messageAccumulator.messageToCreate = messageToCreate;
          } else {
            newOrExistingMessageId = messageAccumulator.existingMessageInDB.id;
          }

          const existingAssociation =
            messageAccumulator.existingMessageChannelMessageAssociationInDB;

          const isRefetched =
            isDefined(existingAssociation) &&
            existingAssociation.messageExternalId === message.externalId;

          if (isRefetched) {
            refetchedMessageChannelMessageAssociationIds.push(
              existingAssociation.id,
            );
          }

          if (
            isRefetched &&
            messageAccumulator.existingMessageInDB?.isDraft === true &&
            !message.isDraft
          ) {
            messageAccumulator.sentDraftToRefresh = {
              id: newOrExistingMessageId,
              subject: message.subject,
              receivedAt: message.receivedAt,
              text: message.text,
              isDraft: message.isDraft,
            };
          }

          if (
            isRefetched &&
            canStoreEdits &&
            message.isEdited &&
            (!messageAccumulator.existingMessageInDB?.isEdited ||
              messageAccumulator.existingMessageInDB?.text !== message.text)
          ) {
            messageAccumulator.editedMessageToRefresh = {
              id: newOrExistingMessageId,
              text: message.text,
            };
          }

          if (!isDefined(existingAssociation)) {
            const associationToCreate = associationToCreateByMessageId.get(
              newOrExistingMessageId,
            ) ?? {
              id: v4(),
              messageChannelId,
              messageId: newOrExistingMessageId,
              messageExternalId: message.externalId,
              messageThreadExternalId: message.messageThreadExternalId,
              direction: message.direction,
              ...associationSource,
              ...(isDefined(messageCreatedBy)
                ? { createdBy: messageCreatedBy }
                : {}),
            };

            associationToCreateByMessageId.set(
              newOrExistingMessageId,
              associationToCreate,
            );

            messageAccumulator.messageChannelMessageAssociationToCreate =
              associationToCreate;
          }

          messageAccumulatorMap.set(message.externalId, messageAccumulator);
        }

        const messageThreadsToCreate = Array.from(
          messageAccumulatorMap.values(),
        )
          .map((accumulator) => accumulator.threadToCreate)
          .filter(isDefined);

        const threadSubjectUpdates = new Map<
          string,
          { subject: string; receivedAt: number }
        >();

        for (const message of messages) {
          const messageAccumulator = messageAccumulatorMap.get(
            message.externalId,
          );

          if (!isDefined(messageAccumulator)) {
            continue;
          }

          const hasRefreshedSubject =
            isDefined(messageAccumulator.sentDraftToRefresh) &&
            messageAccumulator.existingMessageInDB?.subject !== message.subject;

          if (
            isDefined(messageAccumulator.existingThreadInDB) &&
            (isDefined(messageAccumulator.messageToCreate) ||
              hasRefreshedSubject) &&
            isDefined(message.subject)
          ) {
            const threadId = messageAccumulator.existingThreadInDB.id;
            const existing = threadSubjectUpdates.get(threadId);
            const receivedAt = message.receivedAt?.getTime() ?? 0;

            if (!isDefined(existing) || receivedAt > existing.receivedAt) {
              threadSubjectUpdates.set(threadId, {
                subject: message.subject,
                receivedAt,
              });
            }
          }
        }

        if (messageThreadsToCreate.length > 0) {
          await messageThreadRepository.insert(messageThreadsToCreate);
        }

        if (threadSubjectUpdates.size > 0) {
          await messageThreadRepository.upsert(
            Array.from(threadSubjectUpdates.entries()).map(
              ([id, { subject }]) => ({ id, subject }),
            ),
            ['id'],
          );
        }

        const messagesToCreate = Array.from(messageAccumulatorMap.values())
          .map((accumulator) => accumulator.messageToCreate)
          .filter(isDefined);

        await messageRepository.insert(messagesToCreate);

        // Sync can import a just-sent message before the outbound path saves it
        const existingMessageActorUpdates = messages.flatMap((message) => {
          const existingMessage = messageAccumulatorMap.get(
            message.externalId,
          )?.existingMessageInDB;

          return isDefined(existingMessage) && isDefined(message.createdBy)
            ? [
                {
                  criteria: existingMessage.id,
                  partialEntity: { createdBy: message.createdBy },
                },
              ]
            : [];
        });

        if (existingMessageActorUpdates.length > 0) {
          await messageRepository.updateMany(existingMessageActorUpdates);
        }

        const sentDraftsToRefresh = Array.from(messageAccumulatorMap.values())
          .map((accumulator) => accumulator.sentDraftToRefresh)
          .filter(isDefined);

        await this.refreshSentDrafts(sentDraftsToRefresh, transactionScope);

        await this.refreshEditedMessages(
          Array.from(messageAccumulatorMap.values())
            .map((accumulator) => accumulator.editedMessageToRefresh)
            .filter(isDefined),
          transactionScope,
        );

        const messageChannelMessageAssociationsToCreate = Array.from(
          associationToCreateByMessageId.values(),
        );

        await messageChannelMessageAssociationRepository.insert(
          messageChannelMessageAssociationsToCreate,
        );

        const messageExternalIdsAndIdsMap = new Map<string, string>();
        const messageExternalIdToMessageChannelMessageAssociationIdMap =
          new Map<string, string>();
        const messageExternalIdToMessageThreadIdMap = new Map<string, string>();

        for (const [
          externalId,
          accumulator,
        ] of messageAccumulatorMap.entries()) {
          if (isDefined(accumulator.messageToCreate)) {
            messageExternalIdsAndIdsMap.set(
              externalId,
              accumulator.messageToCreate.id,
            );
          }

          if (isDefined(accumulator.existingMessageInDB)) {
            messageExternalIdsAndIdsMap.set(
              externalId,
              accumulator.existingMessageInDB.id,
            );
          }

          const messageThreadId =
            accumulator.messageToCreate?.messageThreadId ??
            accumulator.existingMessageInDB?.messageThreadId;

          if (isDefined(messageThreadId)) {
            messageExternalIdToMessageThreadIdMap.set(
              externalId,
              messageThreadId,
            );
          }

          const createdAssociationId =
            accumulator.messageChannelMessageAssociationToCreate?.id;
          const existingAssociationId =
            accumulator.existingMessageChannelMessageAssociationInDB?.id;
          const associationId = createdAssociationId ?? existingAssociationId;

          if (isDefined(associationId)) {
            messageExternalIdToMessageChannelMessageAssociationIdMap.set(
              externalId,
              associationId,
            );
          }
        }

        return {
          createdMessages: messagesToCreate,
          refetchedMessageChannelMessageAssociationIds,
          sentDraftMessageIds: sentDraftsToRefresh.map(({ id }) => id),
          messageExternalIdsAndIdsMap,
          messageExternalIdToMessageChannelMessageAssociationIdMap,
          messageExternalIdToMessageThreadIdMap,
        };
      },
      authContext,
      { lite: true },
    );
  }

  private async refreshSentDrafts(
    sentDrafts: MessageToRefresh[],
    transactionScope: WorkspaceTransactionScope,
  ) {
    const messageRepository =
      transactionScope.getRepositoryWithoutPermissionChecks<MessageWorkspaceEntity>(
        'message',
      );

    for (const sentDraftsChunk of chunk(sentDrafts, QUERY_MAX_RECORDS)) {
      await messageRepository.updateMany(
        sentDraftsChunk.map(({ id, subject, receivedAt, text, isDraft }) => ({
          criteria: id,
          partialEntity: { subject, receivedAt, text, isDraft },
        })),
      );
    }
  }

  // isEdited only exists once the workspace upgrade has run
  private async hasMessageIsEditedField(workspaceId: string): Promise<boolean> {
    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
      ]);

    return isDefined(
      flatFieldMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.message.fields.isEdited.universalIdentifier
      ],
    );
  }

  private async refreshEditedMessages(
    editedMessages: Pick<MessageWorkspaceEntity, 'id' | 'text'>[],
    transactionScope: WorkspaceTransactionScope,
  ) {
    const messageRepository =
      transactionScope.getRepositoryWithoutPermissionChecks<MessageWorkspaceEntity>(
        'message',
      );

    for (const editedMessagesChunk of chunk(
      editedMessages,
      QUERY_MAX_RECORDS,
    )) {
      await messageRepository.updateMany(
        editedMessagesChunk.map(({ id, text }) => ({
          criteria: id,
          partialEntity: { text, isEdited: true },
        })),
      );
    }
  }

  private async enrichMessageAccumulatorWithExistingMessages(
    messages: MessageWithParticipants[],
    messageAccumulatorMap: Map<string, MessageAccumulator>,
    existingMessagesInDB: MessageWorkspaceEntity[],
    messageChannelMessageAssociationsReferencingMessageThread: Pick<
      MessageChannelMessageAssociationWorkspaceEntity,
      'messageExternalId' | 'message'
    >[],
  ) {
    for (const message of messages) {
      const messageWithSameExternalIdInChannel =
        messageChannelMessageAssociationsReferencingMessageThread.find(
          (association) => association.messageExternalId === message.externalId,
        )?.message;

      const messageWithSameHeaderMessageId = existingMessagesInDB.find(
        (existingMessage) =>
          existingMessage.headerMessageId === message.headerMessageId,
      );

      const existingMessage =
        messageWithSameExternalIdInChannel ?? messageWithSameHeaderMessageId;

      if (!isDefined(existingMessage)) {
        messageAccumulatorMap.set(message.externalId, {});
        continue;
      }

      messageAccumulatorMap.set(message.externalId, {
        existingMessageInDB: existingMessage,
      });
    }
  }

  private async enrichMessageAccumulatorWithExistingMessageThreadIds(
    messages: MessageWithParticipants[],
    messageAccumulatorMap: Map<string, MessageAccumulator>,
    messageChannelMessageAssociationsReferencingMessageThread: Pick<
      MessageChannelMessageAssociationWorkspaceEntity,
      'messageThreadExternalId' | 'message'
    >[],
    workspaceId: string,
  ) {
    for (const message of messages) {
      const messageAccumulator = messageAccumulatorMap.get(message.externalId);

      if (!isDefined(messageAccumulator)) {
        throw new Error(
          `Message accumulator should reference the message, this should never happen`,
        );
      }

      const messageChannelMessageAssociationReferencingMessageThread =
        messageChannelMessageAssociationsReferencingMessageThread.find(
          (association) =>
            association.messageThreadExternalId ===
            message.messageThreadExternalId,
        );

      const existingThreadIdInDBIfMessageIsExistingInDB =
        messageAccumulator.existingMessageInDB?.messageThreadId;
      const existingThreadIdInDBIfMessageIsReferencedInMessageChannelMessageAssociation =
        messageChannelMessageAssociationReferencingMessageThread?.message
          ?.messageThreadId;

      if (isDefined(existingThreadIdInDBIfMessageIsExistingInDB)) {
        messageAccumulator.existingThreadInDB = {
          id: existingThreadIdInDBIfMessageIsExistingInDB,
        };
      }

      if (
        isDefined(
          existingThreadIdInDBIfMessageIsReferencedInMessageChannelMessageAssociation,
        )
      ) {
        messageAccumulator.existingThreadInDB = {
          id: existingThreadIdInDBIfMessageIsReferencedInMessageChannelMessageAssociation,
        };
      }

      if (
        isDefined(existingThreadIdInDBIfMessageIsExistingInDB) &&
        isDefined(
          existingThreadIdInDBIfMessageIsReferencedInMessageChannelMessageAssociation,
        ) &&
        existingThreadIdInDBIfMessageIsExistingInDB !==
          existingThreadIdInDBIfMessageIsReferencedInMessageChannelMessageAssociation
      ) {
        this.logger.warn(
          `
          WorkspaceId: ${workspaceId} /
          Message ExternalId: ${message.externalId} /
          Message HeaderId: ${message.headerMessageId} /
          Message Thread ExternalId: ${message.messageThreadExternalId} /
          Message Thread Id in DB: ${existingThreadIdInDBIfMessageIsExistingInDB} /
          Message Thread Id in Message Channel Message Association: ${existingThreadIdInDBIfMessageIsReferencedInMessageChannelMessageAssociation} /
          Message Subject: ${message.subject} /
          Message Received At: ${message.receivedAt} /
          Thread inter channel detected`,
        );
      }

      messageAccumulatorMap.set(message.externalId, messageAccumulator);
    }
  }

  private async enrichMessageAccumulatorWithExistingMessageChannelMessageAssociations(
    messages: MessageWithParticipants[],
    messageAccumulatorMap: Map<string, MessageAccumulator>,
    existingMessageChannelMessageAssociations: MessageChannelMessageAssociationWorkspaceEntity[],
  ) {
    for (const message of messages) {
      const messageAccumulator = messageAccumulatorMap.get(message.externalId);

      if (!isDefined(messageAccumulator)) {
        throw new Error(
          `Message accumulator should reference the message, this should never happen`,
        );
      }

      const existingMessage = messageAccumulator.existingMessageInDB;

      if (!isDefined(existingMessage)) {
        continue;
      }

      const existingMessageChannelMessageAssociation =
        existingMessageChannelMessageAssociations.find(
          (association) => association.messageId === existingMessage.id,
        );

      if (existingMessageChannelMessageAssociation) {
        messageAccumulator.existingMessageChannelMessageAssociationInDB =
          existingMessageChannelMessageAssociation;
      }
    }
  }

  private async enrichMessageAccumulatorWithMessageThreadToCreate(
    messages: MessageWithParticipants[],
    messageAccumulatorMap: Map<string, MessageAccumulator>,
    createdBy?: ActorMetadata,
  ) {
    for (const [index, message] of messages.entries()) {
      const messageAccumulator = messageAccumulatorMap.get(message.externalId);

      if (!isDefined(messageAccumulator)) {
        throw new Error(
          `Message accumulator should reference the message, this should never happen`,
        );
      }

      const previousMessageWithSameThreadExternalId = messages.find(
        (otherMessage, otherMessageIndex) =>
          otherMessage.messageThreadExternalId ===
            message.messageThreadExternalId && otherMessageIndex < index,
      );

      let newOrExistingMessageThreadId: string | undefined;

      if (isDefined(messageAccumulator.existingThreadInDB)) {
        newOrExistingMessageThreadId = messageAccumulator.existingThreadInDB.id;
      }

      if (isDefined(previousMessageWithSameThreadExternalId)) {
        const previousMessageAccumulator = messageAccumulatorMap.get(
          previousMessageWithSameThreadExternalId.externalId,
        );

        const previousMessageThreadId =
          previousMessageAccumulator?.threadToCreate?.id ??
          previousMessageAccumulator?.existingThreadInDB?.id;

        if (!isDefined(previousMessageThreadId)) {
          throw new Error(
            `Previous message should have a thread id, either in the messageToCreate or existingMessageInDB`,
          );
        }

        newOrExistingMessageThreadId = previousMessageThreadId;
        messageAccumulator.existingThreadInDB = {
          id: previousMessageThreadId,
        };
      }

      if (!isDefined(newOrExistingMessageThreadId)) {
        newOrExistingMessageThreadId = v4();

        const threadCreatedBy = message.createdBy ?? createdBy;

        messageAccumulator.threadToCreate = {
          id: newOrExistingMessageThreadId,
          subject: message.subject,
          ...(isDefined(threadCreatedBy) ? { createdBy: threadCreatedBy } : {}),
        };
      }

      messageAccumulatorMap.set(message.externalId, messageAccumulator);
    }
  }
}
