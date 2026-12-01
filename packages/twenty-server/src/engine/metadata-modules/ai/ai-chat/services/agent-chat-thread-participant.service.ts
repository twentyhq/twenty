import { Injectable } from '@nestjs/common';

import { AgentChatThreadConversationType } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { IS_PRIVATE_COLUMN_NAME } from 'src/engine/permissions/private-record/constants/is-private-column-name.constant';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { AGENT_CHAT_THREAD_PARTICIPANT_COLUMN_NAMES } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-participant-column-names.constant';
import { AGENT_CHAT_THREAD_ACTIVITY_COLUMNS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-activity-columns.constant';
import { AGENT_CHAT_THREAD_SNOOZE_END_JOB_RETRY_OPTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-snooze-end-job-retry-options.constant';
import { AGENT_CHAT_THREAD_SNOOZE_END_RECHECK_MINIMUM_DELAY_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-snooze-end-recheck-minimum-delay-ms.constant';
import { AGENT_CHAT_IS_IN_INBOX_PREDICATE } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-is-in-inbox-predicate.constant';
import { AGENT_CHAT_CAN_ANSWER_PREDICATE } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-can-answer-predicate.constant';
import { AGENT_CHAT_HAS_UNRESOLVED_MENTION_PREDICATE } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-has-unresolved-mention-predicate.constant';
import { type AgentChatDirectMessageUnreadCountDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-direct-message-unread-count.dto';
import { type AgentChatOpenThreadsSummaryDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-open-threads-summary.dto';
import { type AgentChatThreadParticipantDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-thread-participant.dto';
import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { END_AGENT_CHAT_THREAD_SNOOZE_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-agent-chat-thread-snooze-job-name.constant';
import { type EndAgentChatThreadSnoozeJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-agent-chat-thread-snooze-job.types';
import { AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { AgentChatThreadParticipantEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-participant-event.service';
import { type AgentHistoryTransactionScope } from 'src/engine/metadata-modules/ai/ai-history/types/agent-history-transaction-scope.type';
import { type AgentChatThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-access-args.type';
import { type AgentChatThreadWriteStep } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-write-step.type';
import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { type AgentChatThreadParticipantWrite } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-write.type';
import { type AgentChatThreadActivity } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-activity.type';
import { buildAgentChatThreadParticipantOwnerShareInsert } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-thread-participant-owner-share-insert.util';
import { buildAgentChatThreadActivitySetClause } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-thread-activity-set-clause.util';
import { buildAgentChatThreadParticipantLockKey } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-thread-participant-lock-key.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { findAgentChatSnoozeRemainingDelay } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-agent-chat-snooze-remaining-delay.util';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import {
  type AgentHistoryStorageContext,
  AgentHistoryWorkspaceStorageService,
} from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';
import { AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { buildAgentChatDirectMessageUnreadCountsQuery } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-direct-message-unread-counts-query.util';
import { fallBackWhenPermissionDenied } from 'src/engine/metadata-modules/ai/ai-chat/utils/fall-back-when-permission-denied.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

type BuildParticipantWriteQuery = (tables: {
  participantTable: string;
  threadTable: string;
}) => string;

const ASSIGNMENT_UNREAD_READ_AT = `thread."lastActivityAt" - interval '1 millisecond'`;

const NEXT_PARTICIPANT_UPDATED_AT = `GREATEST(clock_timestamp(), participant."updatedAt" + interval '1 millisecond')`;

const ALL_MENTIONS_RESOLVED_AT = `GREATEST(participant."mentionsResolvedAt", participant."lastMentionedAt")`;

const PARTICIPANT_LOCK_QUERY =
  'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))';

// Saved as ended when already due, since its queued end may have run before this write
const buildSnoozeQuery: BuildParticipantWriteQuery = ({ participantTable }) =>
  `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "${IS_PRIVATE_COLUMN_NAME}", "archivedAt", "snoozedUntil", "isSubscribed")
   VALUES ($1, $2, true, CASE WHEN $3::timestamptz <= clock_timestamp() THEN NULL ELSE clock_timestamp() END, $3, true)
   ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
     "archivedAt" = EXCLUDED."archivedAt",
     "snoozedUntil" = EXCLUDED."snoozedUntil",
     "isSubscribed" = true,
     "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
   RETURNING *`;

const buildMentionResolutionQuery = ({
  participantTable,
}: {
  participantTable: string;
}) =>
  `UPDATE ${participantTable} AS participant
   SET "mentionsResolvedAt" = ${ALL_MENTIONS_RESOLVED_AT}, "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
   WHERE "threadId" = $1 AND "workspaceMemberId" = $2
     AND ${AGENT_CHAT_HAS_UNRESOLVED_MENTION_PREDICATE}
   RETURNING *`;

// For archiving on a member's behalf: an UPDATE that skips a member who does
// not follow the chat, where ARCHIVE would subscribe them
const buildArchiveIfFollowingQuery: BuildParticipantWriteQuery = ({
  participantTable,
}) =>
  `UPDATE ${participantTable} AS participant
   SET "archivedAt" = clock_timestamp(),
     "snoozedUntil" = NULL,
     "mentionsResolvedAt" = ${ALL_MENTIONS_RESOLVED_AT},
     "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
   WHERE "threadId" = $1 AND "workspaceMemberId" = $2 AND "isSubscribed"
   RETURNING *`;

// Mirrored by applyAgentChatInboxAction for the optimistic copy
const INBOX_ACTION_QUERIES: Record<
  AgentChatInboxAction,
  BuildParticipantWriteQuery
> = {
  // Read up to what the thread holds now, never past it, and never back.
  // Reading or marking unread tracks a chat without following it
  [AgentChatInboxAction.READ]: ({ participantTable, threadTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "${IS_PRIVATE_COLUMN_NAME}", "lastReadAt", "isSubscribed")
     SELECT thread.id, $2, true, thread."lastActivityAt", false FROM ${threadTable} thread WHERE thread.id = $1
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "lastReadAt" = GREATEST(participant."lastReadAt", EXCLUDED."lastReadAt"),
       "mentionsResolvedAt" = ${ALL_MENTIONS_RESOLVED_AT},
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  [AgentChatInboxAction.UNREAD]: ({ participantTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "${IS_PRIVATE_COLUMN_NAME}", "lastReadAt", "isSubscribed")
     VALUES ($1, $2, true, NULL, false)
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "lastReadAt" = NULL,
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  [AgentChatInboxAction.ARCHIVE]: ({ participantTable, threadTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "${IS_PRIVATE_COLUMN_NAME}", "archivedAt", "isSubscribed", "lastReadAt")
     SELECT thread.id, $2, true, clock_timestamp(), true, thread."lastActivityAt" FROM ${threadTable} thread WHERE thread.id = $1
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "archivedAt" = EXCLUDED."archivedAt",
       "lastReadAt" = GREATEST(participant."lastReadAt", EXCLUDED."lastReadAt"),
       "snoozedUntil" = NULL,
       "isSubscribed" = true,
       "mentionsResolvedAt" = ${ALL_MENTIONS_RESOLVED_AT},
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  [AgentChatInboxAction.SNOOZE]: buildSnoozeQuery,
  [AgentChatInboxAction.MOVE_TO_INBOX]: ({ participantTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "${IS_PRIVATE_COLUMN_NAME}")
     VALUES ($1, $2, true)
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "archivedAt" = NULL,
       "snoozedUntil" = NULL,
       "isSubscribed" = true,
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  [AgentChatInboxAction.SUBSCRIBE]: ({ participantTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "${IS_PRIVATE_COLUMN_NAME}")
     VALUES ($1, $2, true)
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "isSubscribed" = true,
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  // Files the chat under done and keeps it there whatever happens in it,
  // until the member is mentioned or writes in it again
  [AgentChatInboxAction.UNSUBSCRIBE]: ({ participantTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "${IS_PRIVATE_COLUMN_NAME}", "isSubscribed", "archivedAt")
     VALUES ($1, $2, true, false, clock_timestamp())
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "isSubscribed" = false,
       "archivedAt" = EXCLUDED."archivedAt",
       "snoozedUntil" = NULL,
       "mentionsResolvedAt" = ${ALL_MENTIONS_RESOLVED_AT},
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
};

const EMPTY_OPEN_THREADS_SUMMARY: AgentChatOpenThreadsSummaryDTO = {
  openThreadCount: 0,
  unreadOpenThreadCount: 0,
  unreadTriageThreadCount: 0,
  needsInputThreadCount: 0,
  mentionThreadCount: 0,
  assignedToMeThreadCount: 0,
  assignedThreadCount: 0,
  unassignedThreadCount: 0,
  hasUnreadOpenThread: false,
  hasUnreadMentionThread: false,
  hasUnreadAssignedThread: false,
  hasUnreadNeedsInputThread: false,
  hasUnreadDirectMessageThread: false,
};

const PARTICIPANT_COLUMNS = AGENT_CHAT_THREAD_PARTICIPANT_COLUMN_NAMES.map(
  (columnName) => `"${columnName}"`,
).join(', ');
// Timestamps compared against thread.lastActivityAt are stamped by Postgres
// (clock_timestamp), so ordering follows the database rather than app servers.
// Every row is granted to its member, and every change to it is sent as a
// record event, which only that member is let through to receive.
@Injectable()
export class AgentChatThreadParticipantService {
  constructor(
    @InjectAgentHistoryRepository('agentChatThread')
    private readonly threadRepository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>,
    private readonly sharingService: AgentChatSharingService,
    private readonly participantEventService: AgentChatThreadParticipantEventService,
    @InjectMessageQueue(MessageQueue.delayedJobsQueue)
    private readonly delayedJobsQueueService: MessageQueueService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly storageService: AgentHistoryWorkspaceStorageService,
  ) {}

  async updateInboxState({
    threadIds,
    action,
    snoozedUntil,
    writeThread,
    workspaceId,
    workspaceMemberId,
    isArchivedOnlyIfFollowing = false,
  }: Omit<AgentChatThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
    action: AgentChatInboxAction;
    snoozedUntil: Date | null;
    writeThread?: AgentChatThreadWriteStep;
    isArchivedOnlyIfFollowing?: boolean;
  }): Promise<AgentChatThreadParticipantDTO[]> {
    const isArchiveIfFollowing =
      isArchivedOnlyIfFollowing && action === AgentChatInboxAction.ARCHIVE;
    const isSnooze = action === AgentChatInboxAction.SNOOZE;
    const snoozeEnd = isSnooze ? snoozedUntil : null;

    // Sorted so two writes of the same member lock their rows in one order
    const uniqueThreadIds = [...new Set(threadIds)].sort();
    const memberArgs = { workspaceId, workspaceMemberId };

    await this.assertCanWriteInboxState({
      ...memberArgs,
      threadIds: uniqueThreadIds,
    });

    // Queued before the write, so no saved snooze lacks its end; the end of
    // a snooze that was never saved finds nothing to end
    if (isDefined(snoozeEnd)) {
      for (const threadId of uniqueThreadIds) {
        await this.scheduleSnoozeEnd({
          ...memberArgs,
          threadId,
          snoozedUntil: snoozeEnd.toISOString(),
          delay: Math.max(snoozeEnd.getTime() - Date.now(), 0),
        });
      }
    }

    // The assignee is checked under the thread's lock, which an assignment
    // takes too, so the member cannot be assigned while unsubscribing
    const assertIsNotAssignee: AgentChatThreadWriteStep = async ({
      manager,
      table,
      threadId,
    }) => {
      const [thread] = await manager.query<{ assigneeId: string | null }[]>(
        `SELECT "assigneeId" FROM ${table('agentChatThread')} WHERE id = $1 FOR UPDATE`,
        [threadId],
      );

      if (thread?.assigneeId === workspaceMemberId) {
        throw new AiException(
          'The assignee of a chat cannot unsubscribe from it',
          AiExceptionCode.CHAT_THREAD_ASSIGNEE_CANNOT_UNSUBSCRIBE,
        );
      }
    };

    return this.write(
      {
        ...memberArgs,
        threadIds: uniqueThreadIds,
        isEveryRowRequired: !isArchiveIfFollowing,
      },
      isArchiveIfFollowing
        ? buildArchiveIfFollowingQuery
        : INBOX_ACTION_QUERIES[action],
      isSnooze ? [snoozeEnd] : [],
      action === AgentChatInboxAction.UNSUBSCRIBE
        ? assertIsNotAssignee
        : writeThread,
    );
  }

  async resolveMention({
    writeResponse,
    ...args
  }: AgentChatThreadAccessArgs & {
    writeResponse: AgentChatThreadWriteStep;
  }): Promise<void> {
    await this.write(
      { ...args, threadIds: [args.threadId] },
      buildMentionResolutionQuery,
      [],
      writeResponse,
    );
  }

  async resolveMentionInTransaction({
    scope,
    ...args
  }: AgentChatThreadAccessArgs & {
    scope: Pick<AgentHistoryTransactionScope, 'executeRawQuery'>;
  }): Promise<void> {
    await this.sharingService.assertHasMentionResolutionOrThrow(
      args.workspaceId,
    );
    // Taken by the writes on the other pool too, so before and after stay this write's
    const { table } = await this.storageService.getContext(args.workspaceId);

    await scope.executeRawQuery(PARTICIPANT_LOCK_QUERY, [
      buildAgentChatThreadParticipantLockKey(args),
    ]);
    await scope.executeRawQuery(
      buildMentionResolutionQuery({
        participantTable: table('agentChatThreadParticipant'),
      }),
      [args.threadId, args.workspaceMemberId],
    );
  }

  // An assignee follows the chat and finds it in their inbox, unread unless
  // they assigned it to themselves
  // The assignment is written by writeAssignment in the same transaction, so
  // it is never saved without the assignee following the chat
  async markAsAssigned({
    isSelfAssigned,
    writeAssignment,
    threadId,
    ...args
  }: AgentChatThreadAccessArgs & {
    isSelfAssigned: boolean;
    writeAssignment: AgentChatThreadWriteStep;
  }): Promise<void> {
    await this.write(
      { ...args, threadIds: [threadId] },
      ({ participantTable, threadTable }) =>
        `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "${IS_PRIVATE_COLUMN_NAME}", "lastReadAt")
         SELECT thread.id, $2, true, CASE WHEN $3::boolean THEN thread."lastActivityAt" ELSE ${ASSIGNMENT_UNREAD_READ_AT} END
         FROM ${threadTable} thread WHERE thread.id = $1
         ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
           "lastReadAt" = CASE
             WHEN NOT $3::boolean AND participant."lastReadAt" > EXCLUDED."lastReadAt" THEN EXCLUDED."lastReadAt"
             ELSE participant."lastReadAt"
           END,
           "archivedAt" = NULL,
           "snoozedUntil" = NULL,
           "isSubscribed" = true,
           "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
         RETURNING *`,
      [isSelfAssigned],
      writeAssignment,
    );
  }

  // A snooze ends by moving the chat back to the inbox. The snooze stays
  // recorded, as what brought it back.
  async endSnooze({
    snoozedUntil,
    ...args
  }: EndAgentChatThreadSnoozeJobData): Promise<void> {
    const remainingDelay = await this.threadRepository.query(
      args.workspaceId,
      ({ manager }) =>
        findAgentChatSnoozeRemainingDelay({ manager, snoozedUntil }),
    );

    // This server's clock ran ahead of the database's
    if (remainingDelay > 0) {
      await this.scheduleSnoozeEnd({
        ...args,
        snoozedUntil,
        delay: Math.max(
          remainingDelay,
          AGENT_CHAT_THREAD_SNOOZE_END_RECHECK_MINIMUM_DELAY_MS,
        ),
      });

      return;
    }

    const [readableThreadId] = await this.sharingService.findReadableThreadIds({
      workspaceId: args.workspaceId,
      workspaceMemberId: args.workspaceMemberId,
      threadIds: [args.threadId],
    });

    if (!isDefined(readableThreadId)) {
      return;
    }

    // A snooze the member replaced or cleared since has nothing to end
    await this.write(
      {
        workspaceId: args.workspaceId,
        workspaceMemberId: args.workspaceMemberId,
        threadIds: [args.threadId],
      },
      ({ participantTable, threadTable }) =>
        `UPDATE ${participantTable} AS participant
         SET "archivedAt" = NULL,
           "lastReadAt" = CASE
             WHEN COALESCE(thread."lastActivityAt" <= participant."archivedAt", true) THEN NULL
             ELSE participant."lastReadAt"
           END,
           "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
         FROM ${threadTable} thread
         WHERE thread.id = participant."threadId"
           AND participant."threadId" = $1 AND participant."workspaceMemberId" = $2
           AND participant."snoozedUntil" = $3 AND participant."archivedAt" IS NOT NULL
         RETURNING participant.*`,
      [snoozedUntil],
    );
  }

  async restoreReadAfterUnassignment({
    workspaceId,
    threadId,
    workspaceMemberId,
  }: {
    workspaceId: string;
    threadId: string;
    workspaceMemberId: string;
  }): Promise<void> {
    await this.write(
      { workspaceId, workspaceMemberId, threadIds: [threadId] },
      ({ participantTable, threadTable }) =>
        `UPDATE ${participantTable} AS participant
         SET "lastReadAt" = thread."lastActivityAt", "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
         FROM ${threadTable} thread
         WHERE thread.id = participant."threadId"
           AND participant."threadId" = $1 AND participant."workspaceMemberId" = $2
           AND participant."lastReadAt" = ${ASSIGNMENT_UNREAD_READ_AT}
         RETURNING participant.*`,
    );
  }

  async endChannelSnoozeForFollowers({
    workspaceId,
    threadId,
    snoozedUntil,
  }: {
    workspaceId: string;
    threadId: string;
    snoozedUntil: string;
  }): Promise<boolean> {
    const { isEnded, writes } = await this.threadRepository.query(
      workspaceId,
      async ({ manager, table }) => {
        const [thread] = await manager.query<
          { isWithoutActivitySince: boolean }[]
        >(
          `SELECT ("lastActivityAt" IS NULL OR "lastActivityAt" <= "channelArchivedAt") AS "isWithoutActivitySince"
           FROM ${table('agentChatThread')}
           WHERE id = $1 AND "channelSnoozedUntil" = $2 AND "channelArchivedAt" IS NOT NULL
           FOR UPDATE`,
          [threadId, snoozedUntil],
        );

        if (!isDefined(thread)) {
          return { isEnded: false, writes: [] };
        }

        const followerWrites = thread.isWithoutActivitySince
          ? await this.markFollowersUnreadInTransaction({
              manager,
              table,
              threadId,
            })
          : [];

        await manager.query(
          `UPDATE ${table('agentChatThread')}
           SET "channelArchivedAt" = NULL, "updatedAt" = now()
           WHERE id = $1`,
          [threadId],
        );

        return { isEnded: true, writes: followerWrites };
      },
    );

    await this.emitParticipantWrites({ workspaceId, writes });

    return isEnded;
  }

  private async markFollowersUnreadInTransaction({
    manager,
    table,
    threadId,
  }: Pick<AgentHistoryStorageContext, 'manager' | 'table'> & {
    threadId: string;
  }): Promise<AgentChatThreadParticipantWrite[]> {
    const followersBefore = await manager.query<
      AgentChatThreadParticipantRow[]
    >(
      `SELECT ${PARTICIPANT_COLUMNS} FROM ${table('agentChatThreadParticipant')}
       WHERE "threadId" = $1 AND "isSubscribed" AND "lastReadAt" IS NOT NULL
       FOR UPDATE`,
      [threadId],
    );

    if (followersBefore.length === 0) {
      return [];
    }

    const followersAfter = await manager.query<AgentChatThreadParticipantRow[]>(
      `UPDATE ${table('agentChatThreadParticipant')} AS participant
       SET "lastReadAt" = NULL, "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
       WHERE id = ANY($1::uuid[])
       RETURNING ${PARTICIPANT_COLUMNS}`,
      [followersBefore.map(({ id }) => id)],
    );
    const followerBeforeById = new Map(
      followersBefore.map((follower) => [follower.id, follower]),
    );

    return followersAfter.map((after) => ({
      before: followerBeforeById.get(after.id) ?? null,
      after,
    }));
  }

  async isFollowing(args: AgentChatThreadAccessArgs): Promise<boolean> {
    await this.sharingService.assertHasMentionResolutionOrThrow(
      args.workspaceId,
    );

    const participant = await this.threadRepository.query(
      args.workspaceId,
      ({ manager, table }) => this.findOne({ manager, table, ...args }),
    );

    return participant?.isSubscribed ?? false;
  }

  // For the row written along with a new thread
  async emitParticipantCreated(args: AgentChatThreadAccessArgs): Promise<void> {
    await this.sharingService.assertHasMentionResolutionOrThrow(
      args.workspaceId,
    );

    const participant = await this.threadRepository.query(
      args.workspaceId,
      ({ manager, table }) => this.findOne({ manager, table, ...args }),
    );

    if (!isDefined(participant)) {
      return;
    }

    await this.participantEventService.emitParticipantWritten({
      workspaceId: args.workspaceId,
      before: null,
      after: participant,
    });
  }

  // A member who writes in a thread has read it and follows it again, so
  // their cursor follows the activity they just created
  async recordMemberActivity({
    workspaceId,
    workspaceMemberId,
    threadId,
    text,
  }: AgentChatThreadAccessArgs & {
    text: string;
  }): Promise<AgentChatThreadActivity> {
    const participantObjectMetadataId =
      await this.sharingService.getParticipantObjectMetadataId(workspaceId);

    const { rows, before, after } = await this.threadRepository.query(
      workspaceId,
      async ({ manager, table }) => {
        const before = await this.findOne({
          manager,
          table,
          workspaceId,
          workspaceMemberId,
          threadId,
          lock: true,
        });

        const rows = await manager.query<AgentChatThreadActivity[]>(
          `WITH thread AS (
             UPDATE ${table('agentChatThread')}
             SET "updatedAt" = now(),
               ${buildAgentChatThreadActivitySetClause({ textParameter: '$3', senderWorkspaceMemberIdParameter: '$2::uuid' })},
               "writerWorkspaceMemberIds" = CASE
                 WHEN $2::uuid::text = ANY(COALESCE("writerWorkspaceMemberIds", '{}')) THEN "writerWorkspaceMemberIds"
                 ELSE array_append(COALESCE("writerWorkspaceMemberIds", '{}'), $2::uuid::text)
               END
             WHERE id = $1
             RETURNING id, ${AGENT_CHAT_THREAD_ACTIVITY_COLUMNS}
           ), participant AS (
             INSERT INTO ${table('agentChatThreadParticipant')} AS participant ("threadId", "workspaceMemberId", "${IS_PRIVATE_COLUMN_NAME}", "lastReadAt")
             SELECT thread.id, $2, true, thread."lastActivityAt" FROM thread
             ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
               "lastReadAt" = GREATEST(participant."lastReadAt", EXCLUDED."lastReadAt"),
               "archivedAt" = NULL,
               "snoozedUntil" = NULL,
               "isSubscribed" = true,
               "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
             RETURNING id, "workspaceMemberId"
           ), owner_share AS (
             ${buildAgentChatThreadParticipantOwnerShareInsert({ workspaceId, participantSource: 'participant', objectMetadataIdParameter: '$4' })}
           )
           SELECT ${AGENT_CHAT_THREAD_ACTIVITY_COLUMNS} FROM thread`,
          [threadId, workspaceMemberId, text, participantObjectMetadataId],
        );

        const after = await this.findOne({
          manager,
          table,
          workspaceId,
          workspaceMemberId,
          threadId,
        });

        return { rows, before, after };
      },
    );

    if (rows.length !== 1) {
      return throwAgentChatThreadNotFound();
    }

    if (isDefined(after)) {
      await this.participantEventService.emitParticipantWritten({
        workspaceId,
        before,
        after,
      });
    }

    return rows[0];
  }

  async countMembers({
    workspaceId,
    threadId,
    additionalWorkspaceMemberIds,
  }: {
    workspaceId: string;
    threadId: string;
    additionalWorkspaceMemberIds: string[];
  }): Promise<number> {
    const [{ memberCount }] = await this.threadRepository.query(
      workspaceId,
      ({ manager, table }) =>
        manager.query<{ memberCount: number }[]>(
          `SELECT COUNT(DISTINCT member)::int AS "memberCount" FROM (
             SELECT "workspaceMemberId" AS member
             FROM ${table('agentChatThreadParticipant')}
             WHERE "threadId" = $1
             UNION SELECT unnest($2::uuid[])
           ) members`,
          [threadId, additionalWorkspaceMemberIds],
        ),
    );

    return memberCount;
  }

  // Over the chats the member can open and follows, the way the inbox lists
  // them
  async findOpenThreadsSummary({
    workspaceId,
    workspaceMemberId,
  }: Omit<
    AgentChatThreadAccessArgs,
    'threadId'
  >): Promise<AgentChatOpenThreadsSummaryDTO> {
    await this.sharingService.assertHasMentionResolutionOrThrow(workspaceId);

    const authContext = await this.sharingService.getAuthContextOrThrow({
      workspaceId,
      workspaceMemberId,
    });

    const {
      table,
      inboxObjectNamesByLegacyName: { agentChatThread: threadObjectName },
    } = await this.storageService.getContext(workspaceId);

    const [summary] = await this.workspaceOrmManager
      .executeInWorkspaceContext(async () => {
        const repository =
          this.workspaceOrmManager.getRepository(threadObjectName);
        const readableThreads = await repository
          .createQueryBuilder('thread')
          .select([])
          .addSelect('"thread"."id"', 'id')
          .addSelect('"thread"."lastActivityAt"', 'lastActivityAt')
          .addSelect('"thread"."assigneeId"', 'assigneeId')
          .addSelect(
            '"thread"."pendingQuestionMessageId"',
            'pendingQuestionMessageId',
          )
          .addSelect('"thread"."conversationType"', 'conversationType')
          .addSelect('"thread"."workspaceMemberId"', 'workspaceMemberId')
          .addSelect(
            '"thread"."writerWorkspaceMemberIds"',
            'writerWorkspaceMemberIds',
          )
          .addSelect('"thread"."channelId"', 'channelId')
          .applyRowLevelPermissions();

        return repository.executeRaw<
          Pick<
            AgentChatOpenThreadsSummaryDTO,
            keyof AgentChatOpenThreadsSummaryDTO
          >
        >(
          `WITH open_thread AS (
             SELECT thread."assigneeId", thread."pendingQuestionMessageId", thread."conversationType", ${AGENT_CHAT_HAS_UNRESOLVED_MENTION_PREDICATE} AS "hasUnresolvedMention", ${AGENT_CHAT_CAN_ANSWER_PREDICATE} AS "canAnswer",
               thread."lastActivityAt" IS NOT NULL
                 AND (participant."lastReadAt" IS NULL OR thread."lastActivityAt" > participant."lastReadAt") AS "isUnread"
             FROM (${readableThreads.getQuery()}) thread
             JOIN ${table('agentChatThreadParticipant')} participant
               ON participant."threadId" = thread.id AND participant."workspaceMemberId" = :summaryWorkspaceMemberId
             WHERE ${AGENT_CHAT_IS_IN_INBOX_PREDICATE}
           ),
           triage_thread AS (
             SELECT * FROM open_thread
             WHERE "conversationType" <> '${AgentChatThreadConversationType.DIRECT_MESSAGE}'
           )
           SELECT
             COUNT(*)::int AS "openThreadCount",
             (SELECT COUNT(*) FROM open_thread WHERE "isUnread")::int AS "unreadOpenThreadCount",
             COUNT(*) FILTER (WHERE "isUnread")::int AS "unreadTriageThreadCount",
             COUNT("pendingQuestionMessageId")::int AS "needsInputThreadCount",
             COUNT(*) FILTER (WHERE "hasUnresolvedMention")::int AS "mentionThreadCount",
             COUNT(*) FILTER (WHERE "assigneeId" = :summaryWorkspaceMemberId)::int AS "assignedToMeThreadCount",
             COUNT("assigneeId")::int AS "assignedThreadCount",
             COUNT(*) FILTER (WHERE "assigneeId" IS NULL)::int AS "unassignedThreadCount",
             COALESCE(BOOL_OR("isUnread"), false) AS "hasUnreadOpenThread",
             COALESCE(BOOL_OR("isUnread" AND "hasUnresolvedMention"), false) AS "hasUnreadMentionThread",
             COALESCE(BOOL_OR("isUnread" AND "assigneeId" = :summaryWorkspaceMemberId), false) AS "hasUnreadAssignedThread",
             COALESCE(BOOL_OR("isUnread" AND "pendingQuestionMessageId" IS NOT NULL AND "canAnswer"), false) AS "hasUnreadNeedsInputThread",
             (SELECT COALESCE(BOOL_OR("isUnread"), false) FROM open_thread WHERE "conversationType" = '${AgentChatThreadConversationType.DIRECT_MESSAGE}') AS "hasUnreadDirectMessageThread"
           FROM triage_thread`,
          {
            ...readableThreads.getParameters(),
            summaryWorkspaceMemberId: workspaceMemberId,
          },
        );
      }, authContext)
      .catch(fallBackWhenPermissionDenied([EMPTY_OPEN_THREADS_SUMMARY]));

    return summary;
  }

  async findDirectMessageUnreadCounts({
    workspaceId,
    workspaceMemberId,
  }: Omit<AgentChatThreadAccessArgs, 'threadId'>): Promise<
    AgentChatDirectMessageUnreadCountDTO[]
  > {
    const authContext = await this.sharingService.getAuthContextOrThrow({
      workspaceId,
      workspaceMemberId,
    });

    const {
      table,
      inboxObjectNamesByLegacyName: { agentChatThread: threadObjectName },
    } = await this.storageService.getContext(workspaceId);

    return this.workspaceOrmManager
      .executeInWorkspaceContext(async () => {
        const repository =
          this.workspaceOrmManager.getRepository(threadObjectName);
        const readableDirectMessages = await repository
          .createQueryBuilder('thread')
          .select([])
          .addSelect('"thread"."id"', 'id')
          .addSelect('"thread"."lastActivityAt"', 'lastActivityAt')
          .where('"thread"."conversationType" = :directMessageType', {
            directMessageType: AgentChatThreadConversationType.DIRECT_MESSAGE,
          })
          .applyRowLevelPermissions();

        return repository.executeRaw<
          Pick<
            AgentChatDirectMessageUnreadCountDTO,
            keyof AgentChatDirectMessageUnreadCountDTO
          >
        >(
          buildAgentChatDirectMessageUnreadCountsQuery({
            readableDirectMessagesQuery: readableDirectMessages.getQuery(),
            participantTable: table('agentChatThreadParticipant'),
            messageTable: table('agentMessage'),
          }),
          {
            ...readableDirectMessages.getParameters(),
            unreadWorkspaceMemberId: workspaceMemberId,
            systemMessageRole: AgentMessageRole.SYSTEM,
          },
        );
      }, authContext)
      .catch(fallBackWhenPermissionDenied([]));
  }

  private async scheduleSnoozeEnd({
    delay,
    ...data
  }: EndAgentChatThreadSnoozeJobData & { delay: number }): Promise<void> {
    await this.delayedJobsQueueService.add<EndAgentChatThreadSnoozeJobData>(
      END_AGENT_CHAT_THREAD_SNOOZE_JOB_NAME,
      data,
      {
        delay,
        ...AGENT_CHAT_THREAD_SNOOZE_END_JOB_RETRY_OPTIONS,
        workspaceId: data.workspaceId,
        isWorkspaceJob: true,
      },
    );
  }

  private async findOne({
    manager,
    table,
    workspaceId,
    workspaceMemberId,
    threadId,
    lock = false,
  }: AgentChatThreadAccessArgs &
    Pick<AgentHistoryStorageContext, 'manager' | 'table'> & {
      lock?: boolean;
    }): Promise<AgentChatThreadParticipantRow | null> {
    // Also taken when the row does not exist yet, so two first writes cannot
    // both send it as created
    if (lock) {
      await manager.query(PARTICIPANT_LOCK_QUERY, [
        buildAgentChatThreadParticipantLockKey({
          workspaceId,
          threadId,
          workspaceMemberId,
        }),
      ]);
    }

    const [participant] = await manager.query<AgentChatThreadParticipantRow[]>(
      `SELECT ${PARTICIPANT_COLUMNS}
       FROM ${table('agentChatThreadParticipant')}
       WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
      [threadId, workspaceMemberId],
    );

    return participant ?? null;
  }

  private async assertCanWriteInboxState({
    workspaceId,
    workspaceMemberId,
    threadIds,
  }: Omit<AgentChatThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
  }): Promise<void> {
    const readableThreadIds = await this.sharingService.findReadableThreadIds({
      workspaceId,
      workspaceMemberId,
      threadIds,
    });

    if (readableThreadIds.length !== threadIds.length) {
      throwAgentChatThreadNotFound();
    }
  }

  private async emitParticipantWrites({
    workspaceId,
    writes,
  }: {
    workspaceId: string;
    writes: AgentChatThreadParticipantWrite[];
  }): Promise<void> {
    for (const write of writes) {
      await this.participantEventService.emitParticipantWritten({
        workspaceId,
        ...write,
      });
    }
  }

  // Each row is locked while it is read and written, so the change sent is
  // the one this write made; one transaction writes all of them or none
  private async write(
    {
      workspaceId,
      workspaceMemberId,
      threadIds,
      isEveryRowRequired = false,
    }: Omit<AgentChatThreadAccessArgs, 'threadId'> & {
      threadIds: string[];
      isEveryRowRequired?: boolean;
    },
    buildQuery: BuildParticipantWriteQuery,
    extraParameters: unknown[] = [],
    writeThread?: AgentChatThreadWriteStep,
  ): Promise<AgentChatThreadParticipantRow[]> {
    const objectMetadataId =
      await this.sharingService.getParticipantObjectMetadataId(workspaceId);

    const writes = await this.threadRepository.query(
      workspaceId,
      async ({ manager, table }) => {
        const parameterCount = extraParameters.length + 3;
        const query = `WITH written_participant AS (
             ${buildQuery({
               participantTable: table('agentChatThreadParticipant'),
               threadTable: table('agentChatThread'),
             })}
           ), owner_share AS (
             ${buildAgentChatThreadParticipantOwnerShareInsert({
               workspaceId,
               participantSource: 'written_participant',
               objectMetadataIdParameter: `$${parameterCount}`,
             })}
           )
           SELECT ${PARTICIPANT_COLUMNS} FROM written_participant`;
        const writes: AgentChatThreadParticipantWrite[] = [];

        for (const threadId of threadIds) {
          const before = await this.findOne({
            manager,
            table,
            workspaceId,
            workspaceMemberId,
            threadId,
            lock: true,
          });

          await writeThread?.({ manager, table, threadId });

          const [after] = await manager.query<AgentChatThreadParticipantRow[]>(
            query,
            [threadId, workspaceMemberId, ...extraParameters, objectMetadataId],
          );

          if (isDefined(after)) {
            writes.push({ before, after });
          } else if (isEveryRowRequired) {
            throwAgentChatThreadNotFound();
          }
        }

        return writes;
      },
    );

    await this.emitParticipantWrites({ workspaceId, writes });

    return writes.map(({ after }) => after);
  }
}
