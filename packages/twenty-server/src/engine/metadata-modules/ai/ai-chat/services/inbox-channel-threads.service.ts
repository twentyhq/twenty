import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { INBOX_HAS_UNRESOLVED_MENTION_PREDICATE } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-has-unresolved-mention-predicate.constant';
import { INBOX_CHANNEL_THREAD_PREDICATES } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-thread-predicates.constant';
import {
  INBOX_CHANNEL_THREADS_DEFAULT_PAGE_SIZE,
  INBOX_CHANNEL_THREADS_MAX_PAGE_SIZE,
} from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-threads-page-size.constant';
import { type InboxChannelSummaryDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-summary.dto';
import { type InboxChannelThreadIdsDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-thread-ids.dto';
import { InboxChannelAssignmentFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-assignment-filter.enum';
import { InboxChannelThreadFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-filter.enum';
import { InboxChannelThreadStatus } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-status.enum';
import { InboxChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-access.service';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { buildInboxChannelThreadCursorFilter } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-channel-thread-cursor-filter.util';
import { decodeInboxChannelThreadCursorOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/decode-inbox-channel-thread-cursor-or-throw.util';
import { encodeInboxChannelThreadCursor } from 'src/engine/metadata-modules/ai/ai-chat/utils/encode-inbox-channel-thread-cursor.util';
import { throwInboxChannelsUnavailable } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-channels-unavailable.util';
import { AgentHistoryWorkspaceStorageService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const { STATUS } = INBOX_CHANNEL_THREAD_PREDICATES;

const IS_ASSIGNED_TO_ME =
  'thread."assigneeId" = :channelThreadsWorkspaceMemberId::uuid';

const IS_ASSIGNED = 'thread."assigneeId" IS NOT NULL';

const IS_UNASSIGNED = 'thread."assigneeId" IS NULL';

const NEEDS_INPUT = 'thread."pendingQuestionMessageId" IS NOT NULL';

type ReadableThreadsQuery = (readableThreads: {
  fromClause: string;
  parameters: Record<string, unknown>;
}) => { sql: string; parameters: Record<string, unknown> };

const ASSIGNMENT_FILTERS: Record<InboxChannelAssignmentFilter, string> = {
  [InboxChannelAssignmentFilter.ANY]: '',
  [InboxChannelAssignmentFilter.ASSIGNED]: `AND ${IS_ASSIGNED}`,
  [InboxChannelAssignmentFilter.UNASSIGNED]: `AND ${IS_UNASSIGNED}`,
  [InboxChannelAssignmentFilter.ASSIGNED_TO_ME]: `AND ${IS_ASSIGNED_TO_ME}`,
};

const THREAD_FILTERS: Record<InboxChannelThreadFilter, string> = {
  [InboxChannelThreadFilter.ANY]: '',
  [InboxChannelThreadFilter.NEEDS_INPUT]: `AND ${NEEDS_INPUT}`,
  [InboxChannelThreadFilter.MENTIONED]: `AND ${INBOX_HAS_UNRESOLVED_MENTION_PREDICATE}`,
};

// Computed here because the client cannot load every chat of every channel to sort them
@Injectable()
export class InboxChannelThreadsService {
  constructor(
    private readonly sharingService: InboxSharingService,
    private readonly channelAccessService: InboxChannelAccessService,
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
    status: InboxChannelThreadStatus | null;
    assignment: InboxChannelAssignmentFilter | null;
    filter: InboxChannelThreadFilter | null;
    first: number | null;
    after: string | null;
  }): Promise<InboxChannelThreadIdsDTO> {
    const pageSize = Math.min(
      Math.max(first ?? INBOX_CHANNEL_THREADS_DEFAULT_PAGE_SIZE, 1),
      INBOX_CHANNEL_THREADS_MAX_PAGE_SIZE,
    );
    const cursor = isDefined(after)
      ? decodeInboxChannelThreadCursorOrThrow(after)
      : null;

    if (!(await this.sharingService.hasChannels(authContext.workspace.id))) {
      throwInboxChannelsUnavailable();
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
            AND ${STATUS[status ?? InboxChannelThreadStatus.OPEN]}
            ${ASSIGNMENT_FILTERS[assignment ?? InboxChannelAssignmentFilter.ANY]}
            ${THREAD_FILTERS[filter ?? InboxChannelThreadFilter.ANY]}
            ${buildInboxChannelThreadCursorFilter(cursor)}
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
        ? encodeInboxChannelThreadCursor(lastRow)
        : null,
    };
  }

  async findSummaries({
    authContext,
  }: {
    authContext: AgentInboxCallerAuthContext;
  }): Promise<InboxChannelSummaryDTO[]> {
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
      needsInputCount: number;
      mentionedCount: number;
      assignedToMeCount: number;
      assignedCount: number;
      unassignedCount: number;
      snoozedCount: number;
      doneCount: number;
    }>({
      authContext,
      buildQuery: ({ fromClause, parameters }) => ({
        sql: `SELECT thread."channelId",
              count(*) FILTER (WHERE ${STATUS.OPEN})::int AS "openCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${NEEDS_INPUT})::int AS "needsInputCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${INBOX_HAS_UNRESOLVED_MENTION_PREDICATE})::int AS "mentionedCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${IS_ASSIGNED_TO_ME})::int AS "assignedToMeCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${IS_ASSIGNED})::int AS "assignedCount",
              count(*) FILTER (WHERE ${STATUS.OPEN} AND ${IS_UNASSIGNED})::int AS "unassignedCount",
              count(*) FILTER (WHERE ${STATUS.SNOOZED})::int AS "snoozedCount",
              count(*) FILTER (WHERE ${STATUS.DONE})::int AS "doneCount"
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
      needsInputCount: countByChannelId.get(id)?.needsInputCount ?? 0,
      mentionedCount: countByChannelId.get(id)?.mentionedCount ?? 0,
      assignedToMeCount: countByChannelId.get(id)?.assignedToMeCount ?? 0,
      assignedCount: countByChannelId.get(id)?.assignedCount ?? 0,
      unassignedCount: countByChannelId.get(id)?.unassignedCount ?? 0,
      snoozedCount: countByChannelId.get(id)?.snoozedCount ?? 0,
      doneCount: countByChannelId.get(id)?.doneCount ?? 0,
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
    const { table } = this.storageService.getContext(workspaceId);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const repository = this.workspaceOrmManager.getRepository('inboxThread');
      const readableThreadQueryBuilder = await repository
        .createQueryBuilder('readableThread')
        .select('"readableThread"."id"', 'id')
        .applyRowLevelPermissions();

      const { sql, parameters } = buildQuery({
        fromClause: `FROM ${table('inboxThread')} thread
          LEFT JOIN ${table('inboxThreadParticipant')} participant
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
