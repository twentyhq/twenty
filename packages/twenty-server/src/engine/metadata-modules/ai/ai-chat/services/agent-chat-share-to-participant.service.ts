import { Injectable } from '@nestjs/common';

import chunk from 'lodash.chunk';
import { INBOX_OBJECT_NAMES_BY_LEGACY_NAME } from 'twenty-shared/ai';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { findAgentChatRecordIdsByPrivacy } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-agent-chat-record-ids-by-privacy.util';
import { getWorkspaceAgentHistoryTable } from 'src/engine/metadata-modules/ai/ai-history/utils/get-workspace-agent-history-table.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { IS_PRIVATE_COLUMN_NAME } from 'src/engine/permissions/private-record/constants/is-private-column-name.constant';
import { PrivateRecordSystemWriteService } from 'src/engine/permissions/private-record/services/private-record-system-write.service';
import { RecordShareSystemWriteService } from 'src/engine/permissions/record-share/services/record-share-system-write.service';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const THREAD_BATCH_SIZE = 100;

const SHARED_CHAT_OBJECT_NAMES = [
  'agentChatThread',
  'agentChatThreadParticipant',
  'agentTurn',
  'agentMessage',
  'agentMessagePart',
] as const;

const buildTables = (workspaceId: string) => {
  const table = getWorkspaceAgentHistoryTable(workspaceId);

  return {
    thread: table(INBOX_OBJECT_NAMES_BY_LEGACY_NAME.agentChatThread),
    participant: table(
      INBOX_OBJECT_NAMES_BY_LEGACY_NAME.agentChatThreadParticipant,
    ),
    recordShare: table('recordShare'),
    workspaceMember: table('workspaceMember'),
  };
};

// TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
@Injectable()
export class AgentChatShareToParticipantService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly threadAccessService: AgentChatThreadAccessService,
    private readonly recordShareSystemWriteService: RecordShareSystemWriteService,
    private readonly privateRecordSystemWriteService: PrivateRecordSystemWriteService,
  ) {}

  async moveSharesToParticipants(workspaceId: string): Promise<number> {
    let movedThreadCount = 0;

    for (;;) {
      const batchThreadCount =
        await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
          (transactionScope) =>
            this.moveThreadBatch({ workspaceId, transactionScope }),
          buildSystemAuthContext(workspaceId),
          { lite: true },
        );

      if (batchThreadCount === 0) {
        return movedThreadCount;
      }

      movedThreadCount += batchThreadCount;
    }
  }

  private async moveThreadBatch({
    workspaceId,
    transactionScope,
  }: {
    workspaceId: string;
    transactionScope: WorkspaceTransactionScope;
  }): Promise<number> {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);
    const { id: threadObjectMetadataId } =
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier:
          STANDARD_OBJECTS.agentChatThread.universalIdentifier,
        flatEntityMaps: flatObjectMetadataMaps,
      });
    const { id: participantObjectMetadataId } =
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier:
          STANDARD_OBJECTS.agentChatThreadParticipant.universalIdentifier,
        flatEntityMaps: flatObjectMetadataMaps,
      });
    const tables = buildTables(workspaceId);
    const threads = await transactionScope.executeRawQuery(
      `SELECT thread.id FROM ${tables.thread} thread
       WHERE thread."${IS_PRIVATE_COLUMN_NAME}"
         OR EXISTS (
           SELECT 1 FROM ${tables.recordShare} share
           WHERE share."objectMetadataId" = $1
             AND share."recordId" = thread.id
             AND share."deletedAt" IS NULL
         )
       ORDER BY thread.id
       LIMIT ${THREAD_BATCH_SIZE}
       FOR UPDATE OF thread`,
      [threadObjectMetadataId],
    );
    const threadIds = threads.map(({ id }) => String(id));

    if (!isNonEmptyArray(threadIds)) {
      return 0;
    }

    await this.deleteParticipantsWithoutAccess({
      workspaceId,
      threadIds,
      threadObjectMetadataId,
      participantObjectMetadataId,
      transactionScope,
    });
    await transactionScope.executeRawQuery(
      `INSERT INTO ${tables.participant} ("threadId", "workspaceMemberId", "lastReadAt", "archivedAt", "isSubscribed")
       SELECT DISTINCT thread.id, member.id, thread."lastActivityAt", $3::timestamptz, false
       FROM ${tables.recordShare} share
       JOIN ${tables.thread} thread ON thread.id = share."recordId"
       JOIN ${tables.workspaceMember} member ON member.id = share."principalId" AND member."deletedAt" IS NULL
       WHERE share."objectMetadataId" = $2
         AND share."recordId" = ANY($1::uuid[])
         AND share."deletedAt" IS NULL
         AND share."principalType" = 'WORKSPACE_MEMBER'
         AND share."accessLevel" <> 'NONE'
       ON CONFLICT ("threadId", "workspaceMemberId") DO NOTHING`,
      [threadIds, threadObjectMetadataId, new Date()],
    );

    await this.recordShareSystemWriteService.deleteRecordSharesByRecordIds({
      workspaceId,
      objectMetadataId: threadObjectMetadataId,
      recordIds: threadIds,
      transactionScope,
    });

    for (const objectName of SHARED_CHAT_OBJECT_NAMES) {
      const objectMetadata =
        flatObjectMetadataMaps.byUniversalIdentifier[
          STANDARD_OBJECTS[objectName].universalIdentifier
        ];

      if (!isDefined(objectMetadata)) {
        continue;
      }

      const privateRecordIds = await findAgentChatRecordIdsByPrivacy({
        workspaceId,
        threadIds,
        objectName,
        isPrivate: true,
        transactionScope,
      });

      for (const recordIds of chunk(privateRecordIds, QUERY_MAX_RECORDS)) {
        await this.recordShareSystemWriteService.deleteRecordSharesByRecordIds({
          workspaceId,
          objectMetadataId: objectMetadata.id,
          recordIds,
          transactionScope,
        });
        await this.privateRecordSystemWriteService.setRecordsPrivacy({
          workspaceId,
          objectMetadataId: objectMetadata.id,
          recordIds,
          isPrivate: false,
          transactionScope,
        });
      }
    }

    await this.threadAccessService.recomputeThreadsAccess({
      workspaceId,
      threadIds,
      participantIds: await findAgentChatRecordIdsByPrivacy({
        workspaceId,
        threadIds,
        objectName: 'agentChatThreadParticipant',
        isPrivate: false,
        transactionScope,
      }),
      transactionScope,
    });

    return threadIds.length;
  }

  private async deleteParticipantsWithoutAccess({
    workspaceId,
    threadIds,
    threadObjectMetadataId,
    participantObjectMetadataId,
    transactionScope,
  }: {
    workspaceId: string;
    threadIds: string[];
    threadObjectMetadataId: string;
    participantObjectMetadataId: string;
    transactionScope: WorkspaceTransactionScope;
  }): Promise<void> {
    const tables = buildTables(workspaceId);

    const deletedParticipants = await transactionScope.executeRawQuery(
      `WITH deleted_participant AS (
       DELETE FROM ${tables.participant} participant
       USING ${tables.thread} thread
       WHERE thread.id = participant."threadId"
         AND thread.id = ANY($1::uuid[])
         AND thread."${IS_PRIVATE_COLUMN_NAME}"
         AND participant."${IS_PRIVATE_COLUMN_NAME}"
         AND participant."workspaceMemberId" IS DISTINCT FROM thread."workspaceMemberId"
         AND participant."workspaceMemberId" IS DISTINCT FROM thread."directMessageFirstWorkspaceMemberId"
         AND participant."workspaceMemberId" IS DISTINCT FROM thread."directMessageSecondWorkspaceMemberId"
         AND NOT EXISTS (
           SELECT 1 FROM ${tables.recordShare} share
           WHERE share."objectMetadataId" = $2
             AND share."recordId" = thread.id
             AND share."deletedAt" IS NULL
             AND share."accessLevel" <> 'NONE'
             AND (
               share."principalType" = 'EVERYONE'
               OR share."principalId" = participant."workspaceMemberId"
               OR share."principalId" IN (
                 SELECT target."roleId"
                 FROM ${tables.workspaceMember} member
                 JOIN core."userWorkspace" membership
                   ON membership."userId" = member."userId" AND membership."workspaceId" = $3
                 JOIN core."roleTarget" target
                   ON target."userWorkspaceId" = membership.id AND target."workspaceId" = $3
                 WHERE member.id = participant."workspaceMemberId"
               )
             )
         )
       RETURNING participant.id
       )
       SELECT id FROM deleted_participant`,
      [threadIds, threadObjectMetadataId, workspaceId],
    );

    await this.recordShareSystemWriteService.deleteRecordSharesByRecordIds({
      workspaceId,
      objectMetadataId: participantObjectMetadataId,
      recordIds: deletedParticipants.map(({ id }) => String(id)),
      transactionScope,
    });
  }
}
