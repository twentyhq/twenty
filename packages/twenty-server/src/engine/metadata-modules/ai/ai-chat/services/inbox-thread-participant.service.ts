import { InboxThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-access.service';
import { Injectable } from '@nestjs/common';

import { addMilliseconds, max } from 'date-fns';
import { InboxThreadConversationType } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In, LessThan } from 'typeorm';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { INBOX_THREAD_PARTICIPANT_COLUMN_NAMES } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-participant-column-names.constant';
import { INBOX_THREAD_ACTIVITY_COLUMNS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-activity-columns.constant';
import { INBOX_THREAD_SNOOZE_END_JOB_RETRY_OPTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-snooze-end-job-retry-options.constant';
import { INBOX_THREAD_SNOOZE_END_RECHECK_MINIMUM_DELAY_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-snooze-end-recheck-minimum-delay-ms.constant';
import { INBOX_HAS_UNRESOLVED_MENTION_PREDICATE } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-has-unresolved-mention-predicate.constant';
import { type InboxThreadParticipantDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread-participant.dto';
import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { END_INBOX_THREAD_SNOOZE_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-thread-snooze-job-name.constant';
import { type EndInboxThreadSnoozeJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-thread-snooze-job.types';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxThreadParticipantEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant-event.service';
import { type AgentHistoryTransactionScope } from 'src/engine/metadata-modules/ai/ai-history/types/agent-history-transaction-scope.type';
import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';
import { type InboxThreadWriteStep } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-write-step.type';
import { type InboxThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-participant-row.type';
import { type InboxThreadParticipantWrite } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-participant-write.type';
import { type InboxThreadActivity } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-activity.type';
import { buildInboxThreadActivityValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-activity-values.util';
import { buildNextInboxThreadParticipantUpdatedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-next-inbox-thread-participant-updated-at.util';
import { buildInboxThreadParticipantLockKey } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-participant-lock-key.util';
import { throwInboxThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-thread-not-found.util';
import { buildInboxActionStampParameters } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-action-stamp-parameters.util';
import { computeInboxThreadSnoozeRemainingDelay } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-snooze-remaining-delay.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import {
  type AgentHistoryStorageContext,
  AgentHistoryWorkspaceStorageService,
} from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

type BuildParticipantWriteQuery = (args: {
  participantTable: string;
  threadTable: string;
}) => string;

const MAX_ASSIGNMENT_WRITE_ATTEMPTS = 3;

const NEXT_PARTICIPANT_UPDATED_AT = `GREATEST(clock_timestamp(), participant."updatedAt" + interval '1 millisecond')`;

const ALL_MENTIONS_RESOLVED_AT = `GREATEST(participant."mentionsResolvedAt", participant."lastMentionedAt")`;

const THREAD_SUPPORTS_SUBSCRIPTIONS = `thread."conversationType" IS DISTINCT FROM '${InboxThreadConversationType.DIRECT_MESSAGE}'`;

const PARTICIPANT_LOCK_QUERY =
  'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))';

const buildSnoozeQuery: BuildParticipantWriteQuery = ({ participantTable }) =>
  `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "archivedAt", "snoozedUntil", "isSubscribed")
   VALUES ($1, $2, $4::timestamptz, $3, true)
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
     AND ${INBOX_HAS_UNRESOLVED_MENTION_PREDICATE}
   RETURNING *`;

// For archiving on a member's behalf: an UPDATE that skips a member who does
// not follow the chat, where ARCHIVE would subscribe them
const buildArchiveIfFollowingQuery: BuildParticipantWriteQuery = ({
  participantTable,
}) =>
  `UPDATE ${participantTable} AS participant
   SET "archivedAt" = $3::timestamptz,
     "snoozedUntil" = NULL,
     "mentionsResolvedAt" = ${ALL_MENTIONS_RESOLVED_AT},
     "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
   WHERE "threadId" = $1 AND "workspaceMemberId" = $2 AND "isSubscribed"
   RETURNING *`;

// Mirrored by applyInboxAction for the optimistic copy
const INBOX_ACTION_QUERIES: Record<InboxAction, BuildParticipantWriteQuery> = {
  // Read up to what the thread holds now, never past it, and never back.
  // Reading or marking unread tracks a chat without following it
  [InboxAction.READ]: ({ participantTable, threadTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "lastReadAt", "isSubscribed")
     SELECT thread.id, $2, thread."lastActivityAt", false FROM ${threadTable} thread WHERE thread.id = $1
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "lastReadAt" = GREATEST(participant."lastReadAt", EXCLUDED."lastReadAt"),
       "mentionsResolvedAt" = ${ALL_MENTIONS_RESOLVED_AT},
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  [InboxAction.UNREAD]: ({ participantTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "lastReadAt", "isSubscribed")
     VALUES ($1, $2, NULL, false)
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "lastReadAt" = NULL,
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  [InboxAction.ARCHIVE]: ({ participantTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "archivedAt", "isSubscribed")
     VALUES ($1, $2, $3::timestamptz, true)
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "archivedAt" = EXCLUDED."archivedAt",
       "snoozedUntil" = NULL,
       "isSubscribed" = true,
       "mentionsResolvedAt" = ${ALL_MENTIONS_RESOLVED_AT},
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  [InboxAction.SNOOZE]: buildSnoozeQuery,
  [InboxAction.MOVE_TO_INBOX]: ({ participantTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId")
     VALUES ($1, $2)
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "archivedAt" = NULL,
       "snoozedUntil" = NULL,
       "isSubscribed" = true,
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  [InboxAction.SUBSCRIBE]: ({ participantTable, threadTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId")
     SELECT thread.id, $2 FROM ${threadTable} thread
     WHERE thread.id = $1 AND ${THREAD_SUPPORTS_SUBSCRIPTIONS}
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "isSubscribed" = true,
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
  // Files the chat under done and keeps it there whatever happens in it,
  // until the member is mentioned or writes in it again
  [InboxAction.UNSUBSCRIBE]: ({ participantTable, threadTable }) =>
    `INSERT INTO ${participantTable} AS participant ("threadId", "workspaceMemberId", "isSubscribed", "archivedAt")
     SELECT thread.id, $2::uuid, false, $3::timestamptz FROM ${threadTable} thread
     WHERE thread.id = $1 AND ${THREAD_SUPPORTS_SUBSCRIPTIONS}
       AND thread."assigneeId" IS DISTINCT FROM $2::uuid
     FOR UPDATE
     ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
       "isSubscribed" = false,
       "archivedAt" = EXCLUDED."archivedAt",
       "snoozedUntil" = NULL,
       "mentionsResolvedAt" = ${ALL_MENTIONS_RESOLVED_AT},
       "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
     RETURNING *`,
};

const PARTICIPANT_COLUMNS = INBOX_THREAD_PARTICIPANT_COLUMN_NAMES.map(
  (columnName) => `"${columnName}"`,
).join(', ');
// Every row is granted to its member, and every change to it is sent as a
// record event, which only that member is let through to receive.
@Injectable()
export class InboxThreadParticipantService {
  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    private readonly sharingService: InboxSharingService,
    private readonly participantEventService: InboxThreadParticipantEventService,
    @InjectMessageQueue(MessageQueue.delayedJobsQueue)
    private readonly delayedJobsQueueService: MessageQueueService,
    private readonly threadAccessService: InboxThreadAccessService,
    private readonly storageService: AgentHistoryWorkspaceStorageService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
  ) {}

  async updateInboxState({
    threadIds,
    action,
    snoozedUntil,
    writeChannelCopies,
    workspaceId,
    workspaceMemberId,
    isArchivedOnlyIfFollowing = false,
  }: Omit<InboxThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
    action: InboxAction;
    snoozedUntil: Date | null;
    writeChannelCopies?: (context: AgentHistoryStorageContext) => Promise<void>;
    isArchivedOnlyIfFollowing?: boolean;
  }): Promise<InboxThreadParticipantDTO[]> {
    const isArchiveIfFollowing =
      isArchivedOnlyIfFollowing && action === InboxAction.ARCHIVE;
    const isSnooze = action === InboxAction.SNOOZE;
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

    const isSubscriptionChange =
      action === InboxAction.SUBSCRIBE || action === InboxAction.UNSUBSCRIBE;

    return this.write({
      ...memberArgs,
      threadIds: uniqueThreadIds,
      isEveryRowRequired: !isArchiveIfFollowing && !isSubscriptionChange,
      buildQuery: isArchiveIfFollowing
        ? buildArchiveIfFollowingQuery
        : INBOX_ACTION_QUERIES[action],
      buildExtraParameters: () =>
        buildInboxActionStampParameters({ action, snoozedUntil: snoozeEnd }),
      writeChannelCopies,
    });
  }

  async resolveMention({
    writeResponse,
    ...args
  }: InboxThreadAccessArgs & {
    writeResponse: InboxThreadWriteStep;
  }): Promise<void> {
    await this.write({
      ...args,
      threadIds: [args.threadId],
      buildQuery: buildMentionResolutionQuery,
      writeThread: writeResponse,
    });
  }

  async resolveMentionInTransaction({
    scope,
    ...args
  }: InboxThreadAccessArgs & {
    scope: Pick<AgentHistoryTransactionScope, 'executeRawQuery'>;
  }): Promise<void> {
    await this.sharingService.assertHasMentionResolutionOrThrow(
      args.workspaceId,
    );
    const { table } = this.storageService.getContext(args.workspaceId);

    // Taken by the writes on the other pool too, so before and after stay this write's
    await scope.executeRawQuery(PARTICIPANT_LOCK_QUERY, [
      buildInboxThreadParticipantLockKey(args),
    ]);
    await scope.executeRawQuery(
      buildMentionResolutionQuery({
        participantTable: table('inboxThreadParticipant'),
      }),
      [args.threadId, args.workspaceMemberId],
    );
  }

  async markAsAssigned({
    transactionScope,
    workspaceMemberId,
    threads,
    isSelfAssigned,
  }: {
    transactionScope: WorkspaceTransactionScope;
    workspaceMemberId: string;
    threads: Pick<InboxThreadWorkspaceEntity, 'id' | 'lastActivityAt'>[];
    isSelfAssigned: boolean;
  }): Promise<void> {
    const { workspaceId } = transactionScope;
    const threadIds = threads.map(({ id }) => id);
    const participantRepository =
      transactionScope.getRepositoryWithoutPermissionChecks<InboxThreadParticipantRow>(
        'inboxThreadParticipant',
        { shouldSkipEventEmission: true },
      );
    const findParticipants = () =>
      participantRepository.find({
        select: INBOX_THREAD_PARTICIPANT_COLUMN_NAMES,
        where: { threadId: In(threadIds), workspaceMemberId },
        withDeleted: true,
      });

    const { identifiers } = await participantRepository.insert(
      threads.map(({ id, lastActivityAt }) => ({
        threadId: id,
        workspaceMemberId,
        lastReadAt: isSelfAssigned ? lastActivityAt : null,
        isSubscribed: true,
      })),
      { onConflictDoNothing: true },
    );
    const insertedIds = new Set(identifiers.map(({ id }) => id));
    const beforeById = new Map<string, InboxThreadParticipantRow>();
    let participants = await findParticipants();

    for (let attempt = 0; attempt < MAX_ASSIGNMENT_WRITE_ATTEMPTS; attempt++) {
      const pending = participants.filter(
        ({ id }) => !insertedIds.has(id) && !beforeById.has(id),
      );

      if (!isNonEmptyArray(pending)) {
        break;
      }

      const { generatedMaps } = await participantRepository.update(
        pending.map(({ id, updatedAt }) => ({
          id,
          updatedAt: LessThan(addMilliseconds(updatedAt, 1)),
        })),
        {
          ...(isSelfAssigned ? {} : { lastReadAt: null }),
          archivedAt: null,
          snoozedUntil: null,
          isSubscribed: true,
          updatedAt: buildNextInboxThreadParticipantUpdatedAt(
            max(pending.map(({ updatedAt }) => updatedAt)),
          ),
        },
      );
      const updatedIds = new Set(generatedMaps.map(({ id }) => id));

      for (const participant of pending) {
        if (updatedIds.has(participant.id)) {
          beforeById.set(participant.id, participant);
        }
      }

      participants = await findParticipants();
    }

    if (insertedIds.size + beforeById.size !== threadIds.length) {
      throw new Error(
        'Inbox participants changed repeatedly during assignment',
      );
    }

    await this.threadAccessService.recomputeThreadsAccess({
      workspaceId,
      threadIds: participants
        .filter(({ id }) => insertedIds.has(id))
        .map(({ threadId }) => threadId),
      participantIds: [...insertedIds],
      transactionScope,
    });

    const writes = participants.map((after) => ({
      before: beforeById.get(after.id) ?? null,
      after,
    }));

    transactionScope.afterCommit(() =>
      this.emitParticipantWrites({ workspaceId, writes }),
    );
  }

  // A snooze ends by moving the chat back to the inbox. The snooze stays
  // recorded, as what brought it back.
  async endSnooze({
    snoozedUntil,
    ...args
  }: EndInboxThreadSnoozeJobData): Promise<void> {
    const remainingDelay = computeInboxThreadSnoozeRemainingDelay(snoozedUntil);

    if (remainingDelay > 0) {
      await this.scheduleSnoozeEnd({
        ...args,
        snoozedUntil,
        delay: Math.max(
          remainingDelay,
          INBOX_THREAD_SNOOZE_END_RECHECK_MINIMUM_DELAY_MS,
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
    await this.write({
      workspaceId: args.workspaceId,
      workspaceMemberId: args.workspaceMemberId,
      threadIds: [args.threadId],
      buildQuery: ({ participantTable }) =>
        `UPDATE ${participantTable} AS participant
         SET "archivedAt" = NULL, "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
         WHERE "threadId" = $1 AND "workspaceMemberId" = $2
           AND "snoozedUntil" = $3 AND "archivedAt" IS NOT NULL
         RETURNING *`,
      buildExtraParameters: () => [snoozedUntil],
    });
  }

  async findFollowedThreadIds({
    workspaceId,
    workspaceMemberId,
    threadIds,
  }: Omit<InboxThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
  }): Promise<Set<string>> {
    if (!isNonEmptyArray(threadIds)) {
      return new Set();
    }

    await this.sharingService.assertHasMentionResolutionOrThrow(workspaceId);

    const followedParticipants =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<InboxThreadParticipantRow>(
              'inboxThreadParticipant',
            )
            .find({
              select: ['threadId'],
              where: {
                workspaceMemberId,
                threadId: In(threadIds),
                isSubscribed: true,
              },
              withDeleted: true,
            }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    return new Set(followedParticipants.map(({ threadId }) => threadId));
  }

  // For the row written along with a new thread
  async emitParticipantCreated(args: InboxThreadAccessArgs): Promise<void> {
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
  }: InboxThreadAccessArgs & {
    text: string | null;
  }): Promise<InboxThreadActivity> {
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
        const activityValues = buildInboxThreadActivityValues({
          text,
          senderWorkspaceMemberId: workspaceMemberId,
        });

        const rows = await manager.query<InboxThreadActivity[]>(
          `WITH thread AS (
             UPDATE ${table('inboxThread')}
             SET "updatedAt" = now(),
               "lastActivityAt" = $4::timestamptz,
               "lastMessageText" = $3,
               "lastMessageSenderWorkspaceMemberId" = $2::uuid,
               "writerWorkspaceMemberIds" = CASE
                 WHEN $2::uuid::text = ANY(COALESCE("writerWorkspaceMemberIds", '{}')) THEN "writerWorkspaceMemberIds"
                 ELSE array_append(COALESCE("writerWorkspaceMemberIds", '{}'), $2::uuid::text)
               END
             WHERE id = $1
             RETURNING id, ${INBOX_THREAD_ACTIVITY_COLUMNS}
           ), participant AS (
             INSERT INTO ${table('inboxThreadParticipant')} AS participant ("threadId", "workspaceMemberId", "lastReadAt")
             SELECT thread.id, $2, thread."lastActivityAt" FROM thread
             ON CONFLICT ("threadId", "workspaceMemberId") DO UPDATE SET
               "lastReadAt" = GREATEST(participant."lastReadAt", EXCLUDED."lastReadAt"),
               "archivedAt" = NULL,
               "snoozedUntil" = NULL,
               "isSubscribed" = true,
               "updatedAt" = ${NEXT_PARTICIPANT_UPDATED_AT}
             RETURNING id, "workspaceMemberId"
           )
           SELECT ${INBOX_THREAD_ACTIVITY_COLUMNS} FROM thread`,
          [
            threadId,
            workspaceMemberId,
            activityValues.lastMessageText,
            activityValues.lastActivityAt,
          ],
        );

        const after = await this.findOne({
          manager,
          table,
          workspaceId,
          workspaceMemberId,
          threadId,
        });

        if (!isDefined(before) && isDefined(after)) {
          await this.threadAccessService.recomputeThreadsAccess({
            workspaceId,
            threadIds: [threadId],
            participantIds: [after.id],
            transactionScope: {
              workspaceId,
              executeRawQuery: (sql, parameters = []) =>
                manager.query(sql, parameters),
            },
          });
        }

        return { rows, before, after };
      },
    );

    if (rows.length !== 1) {
      return throwInboxThreadNotFound();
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
             FROM ${table('inboxThreadParticipant')}
             WHERE "threadId" = $1
             UNION SELECT unnest($2::uuid[])
           ) members`,
          [threadId, additionalWorkspaceMemberIds],
        ),
    );

    return memberCount;
  }

  private async scheduleSnoozeEnd({
    delay,
    ...data
  }: EndInboxThreadSnoozeJobData & { delay: number }): Promise<void> {
    await this.delayedJobsQueueService.add<EndInboxThreadSnoozeJobData>(
      END_INBOX_THREAD_SNOOZE_JOB_NAME,
      data,
      {
        delay,
        ...INBOX_THREAD_SNOOZE_END_JOB_RETRY_OPTIONS,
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
  }: InboxThreadAccessArgs &
    Pick<AgentHistoryStorageContext, 'manager' | 'table'> & {
      lock?: boolean;
    }): Promise<InboxThreadParticipantRow | null> {
    // Also taken when the row does not exist yet, so two first writes cannot
    // both send it as created
    if (lock) {
      await manager.query(PARTICIPANT_LOCK_QUERY, [
        buildInboxThreadParticipantLockKey({
          workspaceId,
          threadId,
          workspaceMemberId,
        }),
      ]);
    }

    const [participant] = await manager.query<InboxThreadParticipantRow[]>(
      `SELECT ${PARTICIPANT_COLUMNS}
       FROM ${table('inboxThreadParticipant')}
       WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
      [threadId, workspaceMemberId],
    );

    return participant ?? null;
  }

  private async assertCanWriteInboxState({
    workspaceId,
    workspaceMemberId,
    threadIds,
  }: Omit<InboxThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
  }): Promise<void> {
    const readableThreadIds = await this.sharingService.findReadableThreadIds({
      workspaceId,
      workspaceMemberId,
      threadIds,
    });

    if (readableThreadIds.length !== threadIds.length) {
      throwInboxThreadNotFound();
    }
  }

  private async emitParticipantWrites({
    workspaceId,
    writes,
  }: {
    workspaceId: string;
    writes: InboxThreadParticipantWrite[];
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
  private async write({
    workspaceId,
    workspaceMemberId,
    threadIds,
    isEveryRowRequired = false,
    buildQuery,
    buildExtraParameters = () => [],
    writeThread,
    writeChannelCopies,
  }: Omit<InboxThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
    isEveryRowRequired?: boolean;
    buildQuery: BuildParticipantWriteQuery;
    buildExtraParameters?: () => unknown[];
    writeThread?: InboxThreadWriteStep;
    writeChannelCopies?: (context: AgentHistoryStorageContext) => Promise<void>;
  }): Promise<InboxThreadParticipantRow[]> {
    const writes = await this.threadRepository.query(
      workspaceId,
      async ({ manager, table }) => {
        const query = `WITH written_participant AS (
             ${buildQuery({
               participantTable: table('inboxThreadParticipant'),
               threadTable: table('inboxThread'),
             })}
           )
           SELECT ${PARTICIPANT_COLUMNS} FROM written_participant`;
        const writes: InboxThreadParticipantWrite[] = [];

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

          const extraParameters = buildExtraParameters();
          const [after] = await manager.query<InboxThreadParticipantRow[]>(
            query,
            [threadId, workspaceMemberId, ...extraParameters],
          );

          if (isDefined(after)) {
            writes.push({ before, after });
          } else if (isEveryRowRequired) {
            throwInboxThreadNotFound();
          }
        }

        await writeChannelCopies?.({ manager, table });

        const createdParticipants = writes
          .filter(({ before }) => !isDefined(before))
          .map(({ after }) => after);

        await this.threadAccessService.recomputeThreadsAccess({
          workspaceId,
          threadIds: createdParticipants.map(({ threadId }) => threadId),
          participantIds: createdParticipants.map(({ id }) => id),
          transactionScope: {
            workspaceId,
            executeRawQuery: (sql, parameters = []) =>
              manager.query(sql, parameters),
          },
        });

        return writes;
      },
    );

    await this.emitParticipantWrites({ workspaceId, writes });

    return writes.map(({ after }) => after);
  }
}
