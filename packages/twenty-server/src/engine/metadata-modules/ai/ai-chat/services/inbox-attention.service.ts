import { Injectable } from '@nestjs/common';

import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { AgentChatChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel-access.service';
import { AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { type InboxAttention } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-attention.type';
import { type InboxTriageCounts } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-triage-counts.type';
import { buildInboxAttentionSummary } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-attention-summary.util';
import { buildInboxThreadFacts } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-facts.util';
import { type AgentChatThreadParticipantWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread-participant.workspace-entity';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const PARTICIPANT_COLUMN_NAMES = [
  'lastReadAt',
  'archivedAt',
  'snoozedUntil',
  'isSubscribed',
  'lastMentionedAt',
  'mentionsResolvedAt',
];

const THREAD_COLUMN_NAMES = [
  'id',
  'conversationType',
  'lastActivityAt',
  'pendingQuestionMessageId',
  'assigneeId',
  'workspaceMemberId',
  'directMessageFirstWorkspaceMemberId',
  'directMessageSecondWorkspaceMemberId',
];

const THREAD_CHANNEL_COLUMN_NAMES = [
  'channelId',
  'channelArchivedAt',
  'channelSnoozedUntil',
];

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
        triageCounts: EMPTY_INBOX_TRIAGE_COUNTS,
      };
    }

    const hasChannels = await this.sharingService.hasChannels(workspaceId);

    const [participants, triageCounts, accessibleChannels, settingsByUserId] =
      await Promise.all([
        this.findAttentionCandidates({ authContext, hasChannels }),
        this.findTriageCounts({ authContext }),
        hasChannels
          ? this.channelAccessService.findCallerAccessibleChannels(authContext)
          : [],
        this.userWorkspaceService.findInboxNotificationSettingsByUserId({
          workspaceId,
          userIds: [authContext.user.id],
        }),
      ]);

    return {
      ...buildInboxAttentionSummary({
        threads: participants.map(({ thread, ...participant }) => ({
          threadId: thread.id,
          conversationType: thread.conversationType,
          facts: buildInboxThreadFacts({
            workspaceMemberId: authContext.workspaceMemberId,
            thread,
            participant,
          }),
        })),
        preferences:
          settingsByUserId[authContext.user.id]?.inboxAttentionPreferences ??
          {},
        accessibleChannelIds: accessibleChannels.map(({ id }) => id),
      }),
      triageCounts,
    };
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
          ...(hasChannels ? THREAD_CHANNEL_COLUMN_NAMES : []),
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
