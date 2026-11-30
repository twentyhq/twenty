import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { AGENT_CHAT_IS_IN_INBOX_PREDICATE } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-is-in-inbox-predicate.constant';
import { AGENT_CHAT_HAS_UNRESOLVED_MENTION_PREDICATE } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-has-unresolved-mention-predicate.constant';
import { AGENT_CHAT_CHANNEL_THREAD_PREDICATES } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-channel-thread-predicates.constant';
import {
  AGENT_CHAT_CHANNEL_THREADS_DEFAULT_PAGE_SIZE,
  AGENT_CHAT_CHANNEL_THREADS_MAX_PAGE_SIZE,
} from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-channel-threads-page-size.constant';
import { type AgentChatChannelSummaryDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-channel-summary.dto';
import { type AgentChatChannelThreadIdsDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-channel-thread-ids.dto';
import { AgentChatChannelAssignmentFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-channel-assignment-filter.enum';
import { AgentChatChannelThreadFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-channel-thread-filter.enum';
import { AgentChatChannelThreadStatus } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-channel-thread-status.enum';
import { AgentChatChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel-access.service';
import { AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { buildAgentChatChannelThreadCursorFilter } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-channel-thread-cursor-filter.util';
import { decodeAgentChatChannelThreadCursorOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/decode-agent-chat-channel-thread-cursor-or-throw.util';
import { encodeAgentChatChannelThreadCursor } from 'src/engine/metadata-modules/ai/ai-chat/utils/encode-agent-chat-channel-thread-cursor.util';
import { throwAgentChatChannelsUnavailable } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-channels-unavailable.util';
import { AgentHistoryWorkspaceStorageService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const { IS_UNREAD, STATUS } = AGENT_CHAT_CHANNEL_THREAD_PREDICATES;

const IS_ASSIGNED_TO_ME =
  'thread."assigneeId" = :channelThreadsWorkspaceMemberId::uuid';

const IS_ASSIGNED = 'thread."assigneeId" IS NOT NULL';

const IS_UNASSIGNED = 'thread."assigneeId" IS NULL';

const NEEDS_INPUT = 'thread."pendingQuestionMessageId" IS NOT NULL';

const IS_WORKSPACE_MEMBER_UNREAD = `(:channelThreadsWorkspaceMemberId::uuid IS NOT NULL AND ${IS_UNREAD})`;

const IS_UNREAD_IN_MY_INBOX = `(${AGENT_CHAT_IS_IN_INBOX_PREDICATE} AND ${IS_UNREAD})`;

type ReadableThreadsQuery = (readableThreads: {
  fromClause: string;
  parameters: Record<string, unknown>;
}) => { sql: string; parameters: Record<string, unknown> };

const ASSIGNMENT_FILTERS: Record<AgentChatChannelAssignmentFilter, string> = {
  [AgentChatChannelAssignmentFilter.ANY]: '',
  [AgentChatChannelAssignmentFilter.ASSIGNED]: `AND ${IS_ASSIGNED}`,
  [AgentChatChannelAssignmentFilter.UNASSIGNED]: `AND ${IS_UNASSIGNED}`,
  [AgentChatChannelAssignmentFilter.ASSIGNED_TO_ME]: `AND ${IS_ASSIGNED_TO_ME}`,
};

const THREAD_FILTERS: Record<AgentChatChannelThreadFilter, string> = {
  [AgentChatChannelThreadFilter.ANY]: '',
  [AgentChatChannelThreadFilter.NEEDS_INPUT]: `AND ${NEEDS_INPUT}`,
  [AgentChatChannelThreadFilter.MENTIONED]: `AND ${AGENT_CHAT_HAS_UNRESOLVED_MENTION_PREDICATE}`,
};

// Computed here because the client cannot load every chat of every channel to sort them
@Injectable()
export class AgentChatChannelThreadsService {
  constructor(
    private readonly sharingService: AgentChatSharingService,
    private readonly channelAccessService: AgentChatChannelAccessService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly storageService: AgentHistoryWorkspaceStorageService,
  ) {}

  async findThreadIds({
    authContext,
    channelId,
    status,
    assignment,
    filter,
    first,
    after,
  }: {
    authContext: AgentInboxCallerAuthContext;
    channelId: string;
    status: AgentChatChannelThreadStatus | null;
    assignment: AgentChatChannelAssignmentFilter | null;
    filter: AgentChatChannelThreadFilter | null;
    first: number | null;
    after: string | null;
  }): Promise<AgentChatChannelThreadIdsDTO> {
    const pageSize = Math.min(
      Math.max(first ?? AGENT_CHAT_CHANNEL_THREADS_DEFAULT_PAGE_SIZE, 1),
      AGENT_CHAT_CHANNEL_THREADS_MAX_PAGE_SIZE,
    );
    const cursor = isDefined(after)
      ? decodeAgentChatChannelThreadCursorOrThrow(after)
      : null;

    if (!(await this.sharingService.hasChannels(authContext.workspace.id))) {
      throwAgentChatChannelsUnavailable();
    }

    await this.channelAccessService.assertCallerChannelAccessOrThrow({
      authContext,
      channelId,
    });

    const rows = await this.queryReadableThreads<{
      id: string;
      lastActivityAt: string | null;
    }>({
      authContext,
      buildQuery: ({ fromClause, parameters }) => ({
        sql: `SELECT thread.id,
              to_char(thread."lastActivityAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "lastActivityAt"
            ${fromClause}
            AND thread."channelId" = :channelThreadsChannelId::uuid
            AND ${STATUS[status ?? AgentChatChannelThreadStatus.OPEN]}
            ${ASSIGNMENT_FILTERS[assignment ?? AgentChatChannelAssignmentFilter.ANY]}
            ${THREAD_FILTERS[filter ?? AgentChatChannelThreadFilter.ANY]}
            ${buildAgentChatChannelThreadCursorFilter(cursor)}
            ORDER BY thread."lastActivityAt" DESC NULLS LAST, thread.id DESC
            LIMIT :channelThreadsLimit`,
        parameters: {
          ...parameters,
          channelThreadsChannelId: channelId,
          channelThreadsCursorLastActivityAt: cursor?.lastActivityAt,
          channelThreadsCursorId: cursor?.id,
          channelThreadsLimit: pageSize + 1,
        },
      }),
    });

    const pageRows = rows.slice(0, pageSize);
    const lastRow = pageRows[pageRows.length - 1];

    return {
      threadIds: pageRows.map(({ id }) => id),
      hasNextPage: rows.length > pageSize,
      endCursor: isDefined(lastRow)
        ? encodeAgentChatChannelThreadCursor(lastRow)
        : null,
    };
  }

  async findSummaries({
    authContext,
  }: {
    authContext: AgentInboxCallerAuthContext;
  }): Promise<AgentChatChannelSummaryDTO[]> {
    if (!(await this.sharingService.hasChannels(authContext.workspace.id))) {
      return [];
    }

    const channels =
      await this.channelAccessService.findCallerAccessibleChannels(authContext);

    if (channels.length === 0) {
      return [];
    }

    const counts = await this.queryReadableThreads<{
      channelId: string;
      openCount: number;
      unreadOpenCount: number;
      needsInputCount: number;
      mentionedCount: number;
      assignedToMeCount: number;
      assignedCount: number;
      unassignedCount: number;
      snoozedCount: number;
      doneCount: number;
      hasUnreadOpen: boolean;
      hasUnreadAssignedToMe: boolean;
      hasUnreadOpenNeedingYou: boolean;
    }>({
      authContext,
      buildQuery: ({ fromClause, parameters }) => ({
        sql: `SELECT thread."channelId",
              count(*) FILTER (WHERE ${STATUS.OPEN})::int AS "openCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${IS_UNREAD_IN_MY_INBOX})::int AS "unreadOpenCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${NEEDS_INPUT})::int AS "needsInputCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${AGENT_CHAT_HAS_UNRESOLVED_MENTION_PREDICATE})::int AS "mentionedCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${IS_ASSIGNED_TO_ME})::int AS "assignedToMeCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${IS_ASSIGNED})::int AS "assignedCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${IS_UNASSIGNED})::int AS "unassignedCount",
              count(*) FILTER (WHERE ${STATUS.SNOOZED})::int AS "snoozedCount",
              count(*) FILTER (WHERE ${STATUS.DONE})::int AS "doneCount",
              COALESCE(bool_or(${STATUS.OPEN} AND ${IS_WORKSPACE_MEMBER_UNREAD}), false) AS "hasUnreadOpen",
              COALESCE(bool_or(${STATUS.OPEN} AND ${IS_ASSIGNED_TO_ME} AND ${IS_WORKSPACE_MEMBER_UNREAD}), false) AS "hasUnreadAssignedToMe",
              COALESCE(bool_or(${STATUS.OPEN} AND ${IS_UNREAD_IN_MY_INBOX} AND (${NEEDS_INPUT} OR ${IS_ASSIGNED_TO_ME} OR ${AGENT_CHAT_HAS_UNRESOLVED_MENTION_PREDICATE})), false) AS "hasUnreadOpenNeedingYou"
            ${fromClause}
            AND thread."channelId" = ANY(:channelThreadsChannelIds::uuid[])
            GROUP BY thread."channelId"`,
        parameters: {
          ...parameters,
          channelThreadsChannelIds: channels.map(({ id }) => id),
        },
      }),
    });

    const countByChannelId = new Map(
      counts.map((count) => [count.channelId, count]),
    );

    return channels.map(({ id }) => ({
      channelId: id,
      openCount: countByChannelId.get(id)?.openCount ?? 0,
      unreadOpenCount: countByChannelId.get(id)?.unreadOpenCount ?? 0,
      needsInputCount: countByChannelId.get(id)?.needsInputCount ?? 0,
      mentionedCount: countByChannelId.get(id)?.mentionedCount ?? 0,
      assignedToMeCount: countByChannelId.get(id)?.assignedToMeCount ?? 0,
      assignedCount: countByChannelId.get(id)?.assignedCount ?? 0,
      unassignedCount: countByChannelId.get(id)?.unassignedCount ?? 0,
      snoozedCount: countByChannelId.get(id)?.snoozedCount ?? 0,
      doneCount: countByChannelId.get(id)?.doneCount ?? 0,
      hasUnreadOpen: countByChannelId.get(id)?.hasUnreadOpen ?? false,
      hasUnreadAssignedToMe:
        countByChannelId.get(id)?.hasUnreadAssignedToMe ?? false,
      hasUnreadOpenNeedingYou:
        countByChannelId.get(id)?.hasUnreadOpenNeedingYou ?? false,
    }));
  }

  // Row level permissions inlined as a subquery so filtering and paging stay one query
  private async queryReadableThreads<TRow extends Record<string, unknown>>({
    authContext,
    buildQuery,
  }: {
    authContext: AgentInboxCallerAuthContext;
    buildQuery: ReadableThreadsQuery;
  }): Promise<TRow[]> {
    await this.sharingService.assertCallerHasAiPermissionOrThrow(authContext);

    const workspaceId = authContext.workspace.id;
    const workspaceMemberId = isUserAuthContext(authContext)
      ? authContext.workspaceMemberId
      : null;
    const {
      table,
      inboxObjectNamesByLegacyName: { agentChatThread: threadObjectName },
    } = await this.storageService.getContext(workspaceId);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const repository =
        this.workspaceOrmManager.getRepository(threadObjectName);
      const readableThreadQueryBuilder = await repository
        .createQueryBuilder('readableThread')
        .select('"readableThread"."id"', 'id')
        .applyRowLevelPermissions();

      const { sql, parameters } = buildQuery({
        fromClause: `FROM ${table('agentChatThread')} thread
          LEFT JOIN ${table('agentChatThreadParticipant')} participant
            ON participant."threadId" = thread.id
            AND participant."workspaceMemberId" = :channelThreadsWorkspaceMemberId::uuid
          WHERE thread."deletedAt" IS NULL
            AND thread.id IN (${readableThreadQueryBuilder.getQuery()})`,
        parameters: {
          ...readableThreadQueryBuilder.getParameters(),
          channelThreadsWorkspaceMemberId: workspaceMemberId,
        },
      });

      return repository.executeRaw<TRow>(sql, parameters);
    }, authContext);
  }
}
