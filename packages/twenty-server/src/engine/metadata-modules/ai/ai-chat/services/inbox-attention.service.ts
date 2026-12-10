import { Injectable } from '@nestjs/common';

import {
  AgentChatThreadConversationType,
  INBOX_ATTENTION_THREAD_CHANNEL_FIELDS,
  INBOX_ATTENTION_THREAD_FIELDS,
  type InboxAttentionPreferences,
} from 'twenty-shared/ai';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { AgentChatChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel-access.service';
import { AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { type InboxAttentionThread } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-attention-thread.type';
import { type InboxAttention } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-attention.type';
import { type InboxTriageCounts } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-triage-counts.type';
import { buildInboxAttentionSummary } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-attention-summary.util';
import { buildInboxThreadFacts } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-facts.util';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { AgentMessageStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-status.enum';
import { AgentHistoryWorkspaceStorageService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';
import { type AgentChatThreadParticipantWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread-participant.workspace-entity';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const PARTICIPANT_COLUMN_NAMES = [
  'lastReadAt',
  'archivedAt',
  'snoozedUntil',
  'isSubscribed',
  'lastMentionedAt',
  'mentionsResolvedAt',
];

const THREAD_COLUMN_NAMES = ['id', ...INBOX_ATTENTION_THREAD_FIELDS];

const IN_INBOX_CONDITION =
  'participant.archivedAt IS NULL OR thread.lastActivityAt > participant.archivedAt';

const ATTENTION_CANDIDATE_CONDITION =
  '(thread.lastActivityAt IS NOT NULL AND (participant.lastReadAt IS NULL OR thread.lastActivityAt > participant.lastReadAt)) OR thread.pendingQuestionMessageId IS NOT NULL';

const EMPTY_INBOX_TRIAGE_COUNTS: InboxTriageCounts = {
  openCount: 0,
  needsInputCount: 0,
  mentionedCount: 0,
  assignedToMeCount: 0,
  assignedCount: 0,
  unassignedCount: 0,
};

@Injectable()
export class InboxAttentionService {
  constructor(
    private readonly sharingService: AgentChatSharingService,
    private readonly channelAccessService: AgentChatChannelAccessService,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly storageService: AgentHistoryWorkspaceStorageService,
  ) {}

  async findInboxAttention({
    authContext,
  }: {
    authContext: AgentInboxCallerAuthContext;
  }): Promise<InboxAttention> {
    const workspaceId = authContext.workspace.id;

    await this.sharingService.assertHasMentionResolutionOrThrow(workspaceId);
    await this.sharingService.assertCallerHasAiPermissionOrThrow(authContext);

    if (!isUserAuthContext(authContext)) {
      return {
        ...buildInboxAttentionSummary({
          threads: [],
          preferences: {},
          accessibleChannelIds: [],
        }),
        directMessages: [],
        triageCounts: EMPTY_INBOX_TRIAGE_COUNTS,
      };
    }

    const hasChannels = await this.sharingService.hasChannels(workspaceId);

    const [threads, triageCounts, accessibleChannels, settingsByUserId] =
      await Promise.all([
        this.findAttentionThreads({ authContext, hasChannels }),
        this.findTriageCounts({ authContext }),
        hasChannels
          ? this.channelAccessService.findCallerAccessibleChannels(authContext)
          : [],
        this.userWorkspaceService.findInboxNotificationSettingsByUserId({
          workspaceId,
          userIds: [authContext.user.id],
        }),
      ]);

    const summary = buildInboxAttentionSummary({
      threads,
      preferences:
        settingsByUserId[authContext.user.id]?.inboxAttentionPreferences ?? {},
      accessibleChannelIds: accessibleChannels.map(({ id }) => id),
    });

    const unreadMessageCountByThreadId = await this.countUnreadMessagesByThread(
      {
        authContext,
        threadIds: summary.directMessages.map(({ threadId }) => threadId),
      },
    );

    return {
      ...summary,
      directMessages: summary.directMessages.map((directMessage) => ({
        ...directMessage,
        count: unreadMessageCountByThreadId.get(directMessage.threadId) ?? 0,
      })),
      triageCounts,
    };
  }

  async countInboxAttention({
    authContext,
    preferences,
  }: {
    authContext: UserWorkspaceAuthContext;
    preferences: InboxAttentionPreferences;
  }): Promise<number> {
    const workspaceId = authContext.workspace.id;

    await this.sharingService.assertHasMentionResolutionOrThrow(workspaceId);
    await this.sharingService.assertCallerHasAiPermissionOrThrow(authContext);

    const threads = await this.findAttentionThreads({
      authContext,
      hasChannels: await this.sharingService.hasChannels(workspaceId),
    });

    return buildInboxAttentionSummary({
      threads,
      preferences,
      accessibleChannelIds: [],
    }).total.count;
  }

  private async findAttentionThreads({
    authContext,
    hasChannels,
  }: {
    authContext: UserWorkspaceAuthContext;
    hasChannels: boolean;
  }): Promise<InboxAttentionThread[]> {
    const participants = await this.findAttentionCandidates({
      authContext,
      hasChannels,
    });

    return participants.map(({ thread, ...participant }) => ({
      threadId: thread.id,
      conversationType: thread.conversationType,
      facts: buildInboxThreadFacts({
        workspaceMemberId: authContext.workspaceMemberId,
        thread,
        participant,
      }),
    }));
  }

  private async findAttentionCandidates({
    authContext,
    hasChannels,
  }: {
    authContext: UserWorkspaceAuthContext;
    hasChannels: boolean;
  }): Promise<AgentChatThreadParticipantWorkspaceEntity[]> {
    return this.readInboxOrDefault({
      authContext,
      fallback: [],
      read: () => {
        const queryBuilder = this.createInboxQueryBuilder(
          authContext.workspaceMemberId,
        ).select(PARTICIPANT_COLUMN_NAMES);

        for (const columnName of [
          ...THREAD_COLUMN_NAMES,
          ...(hasChannels ? INBOX_ATTENTION_THREAD_CHANNEL_FIELDS : []),
        ]) {
          queryBuilder.addSelect(`thread.${columnName}`);
        }

        return queryBuilder
          .andWhere(ATTENTION_CANDIDATE_CONDITION)
          .getMany<AgentChatThreadParticipantWorkspaceEntity>();
      },
    });
  }

  private async findTriageCounts({
    authContext,
  }: {
    authContext: UserWorkspaceAuthContext;
  }): Promise<InboxTriageCounts> {
    return this.readInboxOrDefault({
      authContext,
      fallback: EMPTY_INBOX_TRIAGE_COUNTS,
      read: async () => {
        const triageCounts = await this.createInboxQueryBuilder(
          authContext.workspaceMemberId,
        )
          .select([])
          .addSelect('COUNT(*)::int', 'openCount')
          .addSelect(
            'COUNT(thread.pendingQuestionMessageId)::int',
            'needsInputCount',
          )
          .addSelect(
            'COUNT(*) FILTER (WHERE participant.lastMentionedAt IS NOT NULL AND (participant.mentionsResolvedAt IS NULL OR participant.lastMentionedAt > participant.mentionsResolvedAt))::int',
            'mentionedCount',
          )
          .addSelect(
            'COUNT(*) FILTER (WHERE thread.assigneeId = :triageWorkspaceMemberId)::int',
            'assignedToMeCount',
          )
          .addSelect('COUNT(thread.assigneeId)::int', 'assignedCount')
          .addSelect(
            'COUNT(*) FILTER (WHERE thread.assigneeId IS NULL)::int',
            'unassignedCount',
          )
          .andWhere('thread.conversationType <> :directMessageType', {
            directMessageType: AgentChatThreadConversationType.DIRECT_MESSAGE,
            triageWorkspaceMemberId: authContext.workspaceMemberId,
          })
          .getRawOne<InboxTriageCounts>();

        return triageCounts ?? EMPTY_INBOX_TRIAGE_COUNTS;
      },
    });
  }

  private async countUnreadMessagesByThread({
    authContext,
    threadIds,
  }: {
    authContext: UserWorkspaceAuthContext;
    threadIds: string[];
  }): Promise<Map<string, number>> {
    if (threadIds.length === 0) {
      return new Map();
    }

    const { table } = this.storageService.getContext(authContext.workspace.id);

    // Like chat history, read without permission checks: members cannot read messages through their role
    const counts = await this.workspaceOrmManager.executeInWorkspaceContext(
      () =>
        this.workspaceOrmManager
          .getRepositoryWithoutPermissionChecks('inboxThreadParticipant')
          .executeRaw<{ threadId: string; count: number }>(
            // Delivery clears the read cursor, so your last message also bounds what is read
            `WITH reader AS (
               SELECT participant."threadId",
                 GREATEST(participant."lastReadAt", MAX(own."createdAt")) AS "readUpTo"
               FROM ${table('agentChatThreadParticipant')} participant
               LEFT JOIN ${table('agentMessage')} own
                 ON own."threadId" = participant."threadId"
                 AND own."senderWorkspaceMemberId" = :readerWorkspaceMemberId
                 AND own.status <> :queuedStatus
                 AND own."deletedAt" IS NULL
               WHERE participant."workspaceMemberId" = :readerWorkspaceMemberId
                 AND participant."threadId" IN (:...threadIds)
                 AND participant."deletedAt" IS NULL
               GROUP BY participant."threadId", participant."lastReadAt"
             )
             SELECT reader."threadId", COUNT(*)::int AS count
             FROM reader
             JOIN ${table('agentMessage')} message ON message."threadId" = reader."threadId"
             WHERE message.role <> :systemRole
               AND message.status <> :queuedStatus
               AND message."deletedAt" IS NULL
               AND message."senderWorkspaceMemberId" IS DISTINCT FROM :readerWorkspaceMemberId
               AND (reader."readUpTo" IS NULL OR message."createdAt" > reader."readUpTo")
             GROUP BY reader."threadId"`,
            {
              readerWorkspaceMemberId: authContext.workspaceMemberId,
              threadIds,
              systemRole: AgentMessageRole.SYSTEM,
              queuedStatus: AgentMessageStatus.QUEUED,
            },
          ),
      buildSystemAuthContext(authContext.workspace.id),
      { lite: true },
    );

    return new Map(counts.map(({ threadId, count }) => [threadId, count]));
  }

  private createInboxQueryBuilder(workspaceMemberId: string) {
    return this.workspaceOrmManager
      .getRepository<AgentChatThreadParticipantWorkspaceEntity>(
        'inboxThreadParticipant',
      )
      .createQueryBuilder('participant')
      .innerJoin('participant.thread', 'thread')
      .where({ workspaceMemberId, isSubscribed: true })
      .andWhere(IN_INBOX_CONDITION);
  }

  private async readInboxOrDefault<TResult>({
    authContext,
    fallback,
    read,
  }: {
    authContext: UserWorkspaceAuthContext;
    fallback: TResult;
    read: () => Promise<TResult>;
  }): Promise<TResult> {
    return this.workspaceOrmManager
      .executeInWorkspaceContext(read, authContext)
      .catch((error: unknown) => {
        if (
          error instanceof PermissionsException &&
          error.code === PermissionsExceptionCode.PERMISSION_DENIED
        ) {
          return fallback;
        }

        throw error;
      });
  }
}
