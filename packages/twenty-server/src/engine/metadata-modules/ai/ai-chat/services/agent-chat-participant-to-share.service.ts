import { Injectable } from '@nestjs/common';

import chunk from 'lodash.chunk';
import {
  AgentChatThreadConversationType,
  INBOX_OBJECT_NAMES_BY_LEGACY_NAME,
} from 'twenty-shared/ai';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  RecordShareAccessLevel,
  RecordSharePrincipalType,
  RecordShareRowCause,
} from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Any } from 'typeorm';

import { AGENT_CHAT_ACCESS_SWITCH_BATCH_SIZE } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-access-switch-batch-size.constant';
import { AgentChatChannelGrantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel-grant.service';
import { AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildAgentChatThreadParticipantOwnerShares } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-thread-participant-owner-shares.util';
import { findAgentChatRecordIdsByPrivacy } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-agent-chat-record-ids-by-privacy.util';
import { AGENT_HISTORY_OBJECT_NAMES } from 'src/engine/metadata-modules/ai/ai-history/constants/agent-history-object-names.constant';
import { AgentChatDirectMessageConversationPrivacyService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-chat-direct-message-conversation-privacy.service';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { getWorkspaceAgentHistoryTable } from 'src/engine/metadata-modules/ai/ai-history/utils/get-workspace-agent-history-table.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { IS_PRIVATE_COLUMN_NAME } from 'src/engine/permissions/private-record/constants/is-private-column-name.constant';
import { PrivateRecordSystemWriteService } from 'src/engine/permissions/private-record/services/private-record-system-write.service';
import { RecordShareSystemWriteService } from 'src/engine/permissions/record-share/services/record-share-system-write.service';
import { type RecordShareInput } from 'src/engine/permissions/record-share/types/record-share-input.type';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// TODO(@charlesBochet): remove isPrivate once every workspace reaches chats through access rules
@Injectable()
export class AgentChatParticipantToShareService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly threadAccessService: AgentChatThreadAccessService,
    private readonly channelGrantService: AgentChatChannelGrantService,
    private readonly directMessageConversationPrivacyService: AgentChatDirectMessageConversationPrivacyService,
    private readonly recordShareSystemWriteService: RecordShareSystemWriteService,
    private readonly privateRecordSystemWriteService: PrivateRecordSystemWriteService,
  ) {}

  async restoreShares(workspaceId: string): Promise<number> {
    let restoredThreadCount = 0;

    for (;;) {
      const batchThreadCount =
        await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
          (transactionScope) =>
            this.restoreThreadBatch({ workspaceId, transactionScope }),
          buildSystemAuthContext(workspaceId),
          { lite: true },
        );

      if (batchThreadCount === 0) {
        return restoredThreadCount;
      }

      restoredThreadCount += batchThreadCount;
    }
  }

  private async restoreThreadBatch({
    workspaceId,
    transactionScope,
  }: {
    workspaceId: string;
    transactionScope: WorkspaceTransactionScope;
  }): Promise<number> {
    const lockedThreads = await transactionScope.executeRawQuery(
      `SELECT id FROM ${getWorkspaceAgentHistoryTable(workspaceId)(
        INBOX_OBJECT_NAMES_BY_LEGACY_NAME.agentChatThread,
      )}
       WHERE NOT "${IS_PRIVATE_COLUMN_NAME}"
       ORDER BY id
       LIMIT ${AGENT_CHAT_ACCESS_SWITCH_BATCH_SIZE}
       FOR UPDATE`,
    );
    const threadIds = lockedThreads.map(({ id }) => String(id));

    if (!isNonEmptyArray(threadIds)) {
      return 0;
    }

    const threads = await transactionScope
      .getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
        'inboxThread',
      )
      .find({ where: { id: Any(threadIds) }, withDeleted: true });

    await this.restoreDirectMessageShares({
      workspaceId,
      threads,
      transactionScope,
    });
    await this.restoreThreadAndParticipantShares({
      workspaceId,
      threads,
      transactionScope,
    });
    await this.channelGrantService.replaceRuleGrantsInTransaction({
      transactionScope,
      workspaceId,
      scope: { threadIds },
    });
    await this.threadAccessService.recomputeThreadsAccess({
      workspaceId,
      threadIds,
      participantIds: await findAgentChatRecordIdsByPrivacy({
        workspaceId,
        threadIds,
        objectName: 'agentChatThreadParticipant',
        isPrivate: true,
        transactionScope,
      }),
      transactionScope,
    });

    return threadIds.length;
  }

  private async restoreDirectMessageShares({
    workspaceId,
    threads,
    transactionScope,
  }: {
    workspaceId: string;
    threads: AgentChatThreadWorkspaceEntity[];
    transactionScope: WorkspaceTransactionScope;
  }): Promise<void> {
    for (const {
      id: threadId,
      directMessageFirstWorkspaceMemberId,
      directMessageSecondWorkspaceMemberId,
    } of threads) {
      if (
        !isDefined(directMessageFirstWorkspaceMemberId) ||
        !isDefined(directMessageSecondWorkspaceMemberId)
      ) {
        continue;
      }

      for (const conversationObjectName of AGENT_HISTORY_OBJECT_NAMES) {
        const recordIds = await findAgentChatRecordIdsByPrivacy({
          workspaceId,
          threadIds: [threadId],
          objectName: conversationObjectName,
          isPrivate: false,
          transactionScope,
        });

        for (const conversationRecordIds of chunk(
          recordIds,
          QUERY_MAX_RECORDS,
        )) {
          await this.directMessageConversationPrivacyService.makeConversationRecordsPrivateToPair(
            {
              workspaceId,
              transactionScope,
              pair: [
                directMessageFirstWorkspaceMemberId,
                directMessageSecondWorkspaceMemberId,
              ],
              conversationObjectName,
              conversationRecordIds,
            },
          );
        }
      }
    }
  }

  private async restoreThreadAndParticipantShares({
    workspaceId,
    threads,
    transactionScope,
  }: {
    workspaceId: string;
    threads: AgentChatThreadWorkspaceEntity[];
    transactionScope: WorkspaceTransactionScope;
  }): Promise<void> {
    const { flatObjectMetadataMaps, flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatWorkspaceMemberMaps',
      ]);
    const threadObjectMetadata = findFlatEntityByUniversalIdentifierOrThrow({
      universalIdentifier: STANDARD_OBJECTS.agentChatThread.universalIdentifier,
      flatEntityMaps: flatObjectMetadataMaps,
    });
    const participantObjectMetadata =
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier:
          STANDARD_OBJECTS.agentChatThreadParticipant.universalIdentifier,
        flatEntityMaps: flatObjectMetadataMaps,
      });
    const isActiveMember = (workspaceMemberId: string) => {
      const member = flatWorkspaceMemberMaps.byId[workspaceMemberId];

      return isDefined(member) && !isDefined(member.deletedAt);
    };

    const participants = await transactionScope
      .getRepositoryWithoutPermissionChecks<
        AgentChatThreadParticipantRow & { threadId: string }
      >('inboxThreadParticipant')
      .find({
        where: { threadId: Any(threads.map(({ id }) => id)) },
        withDeleted: true,
      });
    const activeParticipants = participants.filter(({ workspaceMemberId }) =>
      isActiveMember(workspaceMemberId),
    );

    const threadShares = threads
      .filter(
        ({ conversationType }) =>
          conversationType !== AgentChatThreadConversationType.DIRECT_MESSAGE,
      )
      .flatMap(({ id: threadId, workspaceMemberId: ownerId }) => [
        ...(isDefined(ownerId) && isActiveMember(ownerId)
          ? [
              {
                recordId: threadId,
                principalId: ownerId,
                accessLevel: RecordShareAccessLevel.FULL,
                rowCause: RecordShareRowCause.OWNER,
              },
            ]
          : []),
        ...activeParticipants
          .filter(
            (participant) =>
              participant.threadId === threadId &&
              participant.workspaceMemberId !== ownerId,
          )
          .map(({ workspaceMemberId }) => ({
            recordId: threadId,
            principalId: workspaceMemberId,
            accessLevel: RecordShareAccessLevel.READ_WRITE,
            rowCause: RecordShareRowCause.MANUAL,
          })),
      ])
      .map((share) => ({
        ...share,
        objectMetadataId: threadObjectMetadata.id,
        principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
        sourceId: share.recordId,
      }));

    await this.makePrivateWithShares({
      workspaceId,
      objectMetadataId: threadObjectMetadata.id,
      recordIds: threads.map(({ id }) => id),
      recordShares: threadShares,
      transactionScope,
    });
    await this.makePrivateWithShares({
      workspaceId,
      objectMetadataId: participantObjectMetadata.id,
      recordIds: participants.map(({ id }) => id),
      recordShares: buildAgentChatThreadParticipantOwnerShares({
        participants: activeParticipants,
        objectMetadataId: participantObjectMetadata.id,
      }),
      transactionScope,
    });
  }

  private async makePrivateWithShares({
    workspaceId,
    objectMetadataId,
    recordIds,
    recordShares,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    recordShares: RecordShareInput[];
    transactionScope: WorkspaceTransactionScope;
  }): Promise<void> {
    await this.privateRecordSystemWriteService.setRecordsPrivacy({
      workspaceId,
      objectMetadataId,
      recordIds,
      isPrivate: true,
      transactionScope,
    });

    for (const recordSharesBatch of chunk(recordShares, QUERY_MAX_RECORDS)) {
      await this.recordShareSystemWriteService.insertRecordShares({
        workspaceId,
        recordShares: recordSharesBatch,
        transactionScope,
      });
    }
  }
}
