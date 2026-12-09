import { AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { Injectable } from '@nestjs/common';

import {
  type AgentChatInboxState,
  AgentChatThreadConversationType,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { type FindOptionsWhere, IsNull, Not } from 'typeorm';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { AGENT_CHAT_THREAD_PARTICIPANT_COLUMN_NAMES } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-participant-column-names.constant';
import { AGENT_CHAT_THREAD_ACTIVITY_COLUMNS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-activity-columns.constant';
import { AGENT_CHAT_THREAD_SNOOZE_END_JOB_RETRY_OPTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-snooze-end-job-retry-options.constant';
import { AGENT_CHAT_THREAD_SNOOZE_END_RECHECK_MINIMUM_DELAY_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-snooze-end-recheck-minimum-delay-ms.constant';
import { AGENT_CHAT_HAS_UNRESOLVED_MENTION_PREDICATE } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-has-unresolved-mention-predicate.constant';
import { type AgentChatOpenThreadsSummaryDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-open-threads-summary.dto';
import { type AgentChatThreadParticipantDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-thread-participant.dto';
import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { END_AGENT_CHAT_THREAD_SNOOZE_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-agent-chat-thread-snooze-job-name.constant';
import { type EndAgentChatThreadSnoozeJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-agent-chat-thread-snooze-job.types';
import { AgentChatInboxParticipantWriterService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-inbox-participant-writer.service';
import { AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { AgentChatThreadParticipantEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-participant-event.service';
import { type AgentHistoryTransactionScope } from 'src/engine/metadata-modules/ai/ai-history/types/agent-history-transaction-scope.type';
import { type AgentChatThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-access-args.type';
import { type AgentChatThreadWriteStep } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-write-step.type';
import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { type AgentChatThreadParticipantWrite } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-write.type';
import { type AgentChatThreadActivity } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-activity.type';
import { buildInboxActionParticipantValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-action-participant-values.util';
import { buildInboxParticipantArchiveIfFollowingValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-archive-if-following-values.util';
import { buildInboxParticipantAssignedValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-assigned-values.util';
import { buildInboxParticipantMemberActivityValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-member-activity-values.util';
import { buildInboxParticipantMentionResolutionValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-mention-resolution-values.util';
import { buildInboxParticipantSnoozeEndValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-snooze-end-values.util';
import { buildInboxThreadActivityValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-activity-values.util';
import { buildAgentChatThreadParticipantLockKey } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-thread-participant-lock-key.util';
import { buildNextAgentChatThreadParticipantUpdatedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-next-agent-chat-thread-participant-updated-at.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { computeInboxThreadSnoozeRemainingDelay } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-snooze-remaining-delay.util';
import { updateInboxThreadWithWriter } from 'src/engine/metadata-modules/ai/ai-chat/utils/update-inbox-thread-with-writer.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentHistoryWorkspaceStorageService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';
import { AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

type BuildThreadParticipantValues = (args: {
  participant: AgentChatThreadParticipantRow | null;
  thread: Pick<AgentChatThreadWorkspaceEntity, 'lastActivityAt'>;
}) => Partial<AgentChatInboxState> | null;

const IS_IN_INBOX = `(participant."isSubscribed" AND (participant."archivedAt" IS NULL OR thread."lastActivityAt" > participant."archivedAt"))`;

const PARTICIPANT_LOCK_QUERY =
  'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))';

const EMPTY_OPEN_THREADS_SUMMARY: AgentChatOpenThreadsSummaryDTO = {
  openThreadCount: 0,
  unreadOpenThreadCount: 0,
  needsInputThreadCount: 0,
  mentionThreadCount: 0,
  assignedToMeThreadCount: 0,
  assignedThreadCount: 0,
  unassignedThreadCount: 0,
  hasUnreadOpenThread: false,
  hasUnreadMentionThread: false,
  hasUnreadAssignedThread: false,
};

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
    private readonly threadAccessService: AgentChatThreadAccessService,
    private readonly storageService: AgentHistoryWorkspaceStorageService,
    private readonly participantWriterService: AgentChatInboxParticipantWriterService,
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
    const writtenAt = new Date();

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

    const { table } = this.storageService.getContext(workspaceId);

    // The assignee is checked under the thread's lock, which an assignment
    // takes too, so the member cannot be assigned while unsubscribing
    const assertIsNotAssignee: AgentChatThreadWriteStep = async ({
      scope,
      threadId,
    }) => {
      const [thread] = await scope.executeRawQuery(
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

    return this.write({
      ...memberArgs,
      threadIds: uniqueThreadIds,
      isEveryRowRequired: !isArchiveIfFollowing,
      buildValues: isArchiveIfFollowing
        ? ({ participant }) =>
            buildInboxParticipantArchiveIfFollowingValues({
              participant,
              writtenAt,
            })
        : ({ participant, thread }) =>
            buildInboxActionParticipantValues({
              action,
              participant,
              writtenAt,
              threadLastActivityAt: thread.lastActivityAt,
              snoozedUntil: snoozeEnd,
            }),
      writeThread:
        action === AgentChatInboxAction.UNSUBSCRIBE
          ? assertIsNotAssignee
          : writeThread,
    });
  }

  async resolveMention({
    writeResponse,
    ...args
  }: AgentChatThreadAccessArgs & {
    writeResponse: AgentChatThreadWriteStep;
  }): Promise<void> {
    await this.write({
      ...args,
      threadIds: [args.threadId],
      buildValues: buildInboxParticipantMentionResolutionValues,
      writeThread: writeResponse,
    });
  }

  async resolveMentionInTransaction({
    scope,
    ...args
  }: AgentChatThreadAccessArgs & {
    scope: Pick<AgentHistoryTransactionScope, 'executeRawQuery' | 'update'>;
  }): Promise<void> {
    await this.sharingService.assertHasMentionResolutionOrThrow(
      args.workspaceId,
    );

    await this.acquireParticipantLock({ scope, ...args });

    const participant = await this.findParticipant(args);
    const values = buildInboxParticipantMentionResolutionValues({
      participant,
    });

    if (!isDefined(participant) || !isDefined(values)) {
      return;
    }

    await scope.update({
      name: 'agentChatThreadParticipant',
      where: { id: participant.id },
      values: {
        ...values,
        updatedAt: buildNextAgentChatThreadParticipantUpdatedAt(
          participant.updatedAt,
        ),
      },
    });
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
    await this.write({
      ...args,
      threadIds: [threadId],
      buildValues: ({ participant, thread }) =>
        buildInboxParticipantAssignedValues({
          participant,
          isSelfAssigned,
          threadLastActivityAt: thread.lastActivityAt,
        }),
      writeThread: writeAssignment,
    });
  }

  // A snooze ends by moving the chat back to the inbox. The snooze stays
  // recorded, as what brought it back.
  async endSnooze({
    snoozedUntil,
    ...args
  }: EndAgentChatThreadSnoozeJobData): Promise<void> {
    const remainingDelay = computeInboxThreadSnoozeRemainingDelay(snoozedUntil);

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
    await this.write({
      workspaceId: args.workspaceId,
      workspaceMemberId: args.workspaceMemberId,
      threadIds: [args.threadId],
      buildValues: buildInboxParticipantSnoozeEndValues,
      updateCondition: {
        snoozedUntil: new Date(snoozedUntil),
        archivedAt: Not(IsNull()),
      },
    });
  }

  async isFollowing(args: AgentChatThreadAccessArgs): Promise<boolean> {
    await this.sharingService.assertHasMentionResolutionOrThrow(
      args.workspaceId,
    );

    const participant = await this.findParticipant(args);

    return participant?.isSubscribed ?? false;
  }

  // For the row written along with a new thread
  async emitParticipantCreated(args: AgentChatThreadAccessArgs): Promise<void> {
    await this.sharingService.assertHasMentionResolutionOrThrow(
      args.workspaceId,
    );

    const participant = await this.findParticipant(args);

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
    text: string | null;
  }): Promise<AgentChatThreadActivity> {
    const participantObjectMetadataId =
      await this.sharingService.getParticipantObjectMetadataId(workspaceId);
    const isRuleAccessEnabled =
      await this.threadAccessService.isRuleAccessEnabled(workspaceId);

    const activityValues = buildInboxThreadActivityValues({
      text,
      senderWorkspaceMemberId: workspaceMemberId,
    });

    const { activity, participantWrites } =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        async (scope) => {
          await this.acquireParticipantLock({
            scope,
            workspaceId,
            workspaceMemberId,
            threadId,
          });

          const threadRepository =
            scope.getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
              'inboxThread',
              { shouldSkipEventEmission: true },
            );

          await updateInboxThreadWithWriter({
            threadRepository,
            threadId,
            values: activityValues,
            writerWorkspaceMemberId: workspaceMemberId,
          });

          const { lastActivityAt, updatedAt, ...recordedColumns } =
            (await threadRepository.findOne({
              where: { id: threadId },
              select: AGENT_CHAT_THREAD_ACTIVITY_COLUMNS,
              withDeleted: true,
            })) ?? throwAgentChatThreadNotFound();

          const participantWrites =
            await this.participantWriterService.upsertParticipantInboxState({
              scope,
              workspaceId,
              threadId,
              workspaceMemberIds: [workspaceMemberId],
              buildValues: (participant) =>
                buildInboxParticipantMemberActivityValues({
                  participant,
                  lastActivityAt: activityValues.lastActivityAt,
                }),
              participantObjectMetadataId,
              isRuleAccessEnabled,
            });

          const activity: AgentChatThreadActivity = {
            ...recordedColumns,
            lastActivityAt: new Date(lastActivityAt ?? updatedAt),
            updatedAt: new Date(updatedAt),
          };

          return { activity, participantWrites };
        },
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    await this.emitParticipantWrites({
      workspaceId,
      writes: participantWrites,
    });

    return activity;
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

    const { table } = this.storageService.getContext(workspaceId);

    const [summary] = await this.workspaceOrmManager
      .executeInWorkspaceContext(async () => {
        const repository =
          this.workspaceOrmManager.getRepository('inboxThread');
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
          .applyRowLevelPermissions();

        return repository.executeRaw<
          Pick<
            AgentChatOpenThreadsSummaryDTO,
            keyof AgentChatOpenThreadsSummaryDTO
          >
        >(
          `WITH open_thread AS (
             SELECT thread."assigneeId", thread."pendingQuestionMessageId", thread."conversationType", ${AGENT_CHAT_HAS_UNRESOLVED_MENTION_PREDICATE} AS "hasUnresolvedMention",
               thread."lastActivityAt" IS NOT NULL
                 AND (participant."lastReadAt" IS NULL OR thread."lastActivityAt" > participant."lastReadAt") AS "isUnread"
             FROM (${readableThreads.getQuery()}) thread
             JOIN ${table('agentChatThreadParticipant')} participant
               ON participant."threadId" = thread.id AND participant."workspaceMemberId" = :summaryWorkspaceMemberId
             WHERE ${IS_IN_INBOX}
           ),
           triage_thread AS (
             SELECT * FROM open_thread
             WHERE "conversationType" <> '${AgentChatThreadConversationType.DIRECT_MESSAGE}'
           )
           SELECT
             COUNT(*)::int AS "openThreadCount",
             (SELECT COUNT(*) FROM open_thread WHERE "isUnread")::int AS "unreadOpenThreadCount",
             COUNT("pendingQuestionMessageId")::int AS "needsInputThreadCount",
             COUNT(*) FILTER (WHERE "hasUnresolvedMention")::int AS "mentionThreadCount",
             COUNT(*) FILTER (WHERE "assigneeId" = :summaryWorkspaceMemberId)::int AS "assignedToMeThreadCount",
             COUNT("assigneeId")::int AS "assignedThreadCount",
             COUNT(*) FILTER (WHERE "assigneeId" IS NULL)::int AS "unassignedThreadCount",
             COALESCE(BOOL_OR("isUnread"), false) AS "hasUnreadOpenThread",
             COALESCE(BOOL_OR("isUnread" AND "hasUnresolvedMention"), false) AS "hasUnreadMentionThread",
             COALESCE(BOOL_OR("isUnread" AND "assigneeId" = :summaryWorkspaceMemberId), false) AS "hasUnreadAssignedThread"
           FROM triage_thread`,
          {
            ...readableThreads.getParameters(),
            summaryWorkspaceMemberId: workspaceMemberId,
          },
        );
      }, authContext)
      .catch((error: unknown) => {
        // A role that cannot read chats has none open
        if (
          error instanceof PermissionsException &&
          error.code === PermissionsExceptionCode.PERMISSION_DENIED
        ) {
          return [EMPTY_OPEN_THREADS_SUMMARY];
        }

        throw error;
      });

    return summary;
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

  // Also taken when the row does not exist yet, so two first writes cannot
  // both send it as created
  private async acquireParticipantLock({
    scope,
    ...args
  }: AgentChatThreadAccessArgs & {
    scope: Pick<WorkspaceTransactionScope, 'executeRawQuery'>;
  }): Promise<void> {
    await scope.executeRawQuery(PARTICIPANT_LOCK_QUERY, [
      buildAgentChatThreadParticipantLockKey(args),
    ]);
  }

  private findParticipant({
    workspaceId,
    workspaceMemberId,
    threadId,
  }: AgentChatThreadAccessArgs): Promise<AgentChatThreadParticipantRow | null> {
    return this.workspaceOrmManager.executeInWorkspaceContext(
      () =>
        this.workspaceOrmManager
          .getRepositoryWithoutPermissionChecks<AgentChatThreadParticipantRow>(
            'inboxThreadParticipant',
            { shouldSkipEventEmission: true },
          )
          .findOne({
            select: AGENT_CHAT_THREAD_PARTICIPANT_COLUMN_NAMES,
            where: { threadId, workspaceMemberId },
            withDeleted: true,
          }),
      buildSystemAuthContext(workspaceId),
      { lite: true },
    );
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
  private async write({
    workspaceId,
    workspaceMemberId,
    threadIds,
    isEveryRowRequired = false,
    buildValues,
    updateCondition,
    writeThread,
  }: Omit<AgentChatThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
    isEveryRowRequired?: boolean;
    buildValues: BuildThreadParticipantValues;
    updateCondition?: FindOptionsWhere<AgentChatThreadParticipantRow>;
    writeThread?: AgentChatThreadWriteStep;
  }): Promise<AgentChatThreadParticipantRow[]> {
    const participantObjectMetadataId =
      await this.sharingService.getParticipantObjectMetadataId(workspaceId);
    const isRuleAccessEnabled =
      await this.threadAccessService.isRuleAccessEnabled(workspaceId);

    const writes =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        async (scope) => {
          const threadRepository =
            scope.getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
              'inboxThread',
              { shouldSkipEventEmission: true },
            );
          const writes: AgentChatThreadParticipantWrite[] = [];

          for (const threadId of threadIds) {
            await this.acquireParticipantLock({
              scope,
              workspaceId,
              workspaceMemberId,
              threadId,
            });

            await writeThread?.({ scope, threadId });

            const thread = await threadRepository.findOne({
              where: { id: threadId },
              select: ['id', 'lastActivityAt'],
              withDeleted: true,
            });
            const [write] = isDefined(thread)
              ? await this.participantWriterService.upsertParticipantInboxState(
                  {
                    scope,
                    workspaceId,
                    threadId,
                    workspaceMemberIds: [workspaceMemberId],
                    buildValues: (participant) =>
                      buildValues({ participant, thread }),
                    updateCondition,
                    participantObjectMetadataId,
                    isRuleAccessEnabled,
                  },
                )
              : [];

            if (isDefined(write)) {
              writes.push(write);
            } else if (isEveryRowRequired) {
              throwAgentChatThreadNotFound();
            }
          }

          return writes;
        },
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    await this.emitParticipantWrites({ workspaceId, writes });

    return writes.map(({ after }) => after);
  }
}
