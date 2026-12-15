import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { In, IsNull, Not } from 'typeorm';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { INBOX_THREAD_SNOOZE_END_JOB_RETRY_OPTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-snooze-end-job-retry-options.constant';
import { INBOX_THREAD_SNOOZE_END_RECHECK_MINIMUM_DELAY_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-snooze-end-recheck-minimum-delay-ms.constant';
import { type InboxThreadParticipantDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread-participant.dto';
import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { END_INBOX_CHANNEL_SNOOZE_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-channel-snooze-job-name.constant';
import { type EndInboxChannelSnoozeJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-channel-snooze-job.types';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant.service';
import { InboxThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-record-event.service';
import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';
import { type InboxThreadTriageChange } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-triage-change.type';
import { type InboxThreadWriteStep } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-write-step.type';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { buildInboxThreadTriageChange } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-triage-change.util';
import { computeInboxThreadArchivedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-archived-at.util';
import { computeInboxThreadSnoozeRemainingDelay } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-snooze-remaining-delay.util';
import { throwInboxThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-thread-not-found.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

// Channel actions write the shared copy, and the actor's if they follow.
// Personal actions write the actor's, and the shared one for the assignee.
@Injectable()
export class InboxThreadTriageService {
  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    private readonly sharingService: InboxSharingService,
    private readonly participantService: InboxThreadParticipantService,
    private readonly threadRecordEventService: InboxThreadRecordEventService,
    @InjectMessageQueue(MessageQueue.delayedJobsQueue)
    private readonly delayedJobsQueueService: MessageQueueService,
  ) {}

  async updateInboxState({
    threadIds,
    action,
    snoozedUntil,
    isArchivedOnlyIfFollowing,
    ...memberArgs
  }: Omit<InboxThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
    action: InboxAction;
    snoozedUntil: Date | null;
    isArchivedOnlyIfFollowing?: boolean;
  }): Promise<InboxThreadParticipantDTO[]> {
    const change = buildInboxThreadTriageChange({ action, snoozedUntil });
    const assignedChannelThreads = isDefined(change)
      ? await this.findAssignedChannelThreads({ ...memberArgs, threadIds })
      : [];

    if (!isDefined(change) || assignedChannelThreads.length === 0) {
      return this.participantService.updateInboxState({
        ...memberArgs,
        threadIds,
        action,
        snoozedUntil,
        isArchivedOnlyIfFollowing,
      });
    }

    for (const thread of assignedChannelThreads) {
      await this.prepareChannelCopyWriteOrThrow({
        ...memberArgs,
        threadId: thread.id,
        change,
      });
    }

    const channelCopyWrite = this.buildChannelCopyWrite({
      change,
      workspaceMemberId: memberArgs.workspaceMemberId,
      threadIds: assignedChannelThreads.map(({ id }) => id),
      isAssigneeOnly: true,
    });

    const participants = await this.participantService.updateInboxState({
      ...memberArgs,
      threadIds,
      action,
      snoozedUntil,
      writeThread: channelCopyWrite.write,
      isArchivedOnlyIfFollowing,
    });

    await this.emitChannelCopiesUpdated({
      workspaceId: memberArgs.workspaceId,
      threadsBefore: assignedChannelThreads,
      threadsAfter: channelCopyWrite.threadsAfter,
    });

    return participants;
  }

  // Every member is checked before any write, so a refusal archives for nobody
  async archiveForMembers({
    workspaceId,
    threadId,
    workspaceMemberIds,
  }: {
    workspaceId: string;
    threadId: string;
    workspaceMemberIds: string[];
  }): Promise<void> {
    const uniqueWorkspaceMemberIds = [...new Set(workspaceMemberIds)];

    for (const workspaceMemberId of uniqueWorkspaceMemberIds) {
      const readableThreadIds = await this.sharingService.findReadableThreadIds(
        { workspaceId, workspaceMemberId, threadIds: [threadId] },
      );

      if (readableThreadIds.length === 0) {
        throwInboxThreadNotFound();
      }
    }

    for (const workspaceMemberId of uniqueWorkspaceMemberIds) {
      await this.updateInboxState({
        workspaceId,
        workspaceMemberId,
        threadIds: [threadId],
        action: InboxAction.ARCHIVE,
        snoozedUntil: null,
        isArchivedOnlyIfFollowing: true,
      });
    }
  }

  async applyToChannelCopy({
    change,
    authContext,
    threadId,
    isCallerInboxKept = false,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadId: string;
    change: InboxThreadTriageChange;
    isCallerInboxKept?: boolean;
  }): Promise<void> {
    const workspaceId = authContext.workspace.id;
    const workspaceMemberId = isUserAuthContext(authContext)
      ? authContext.workspaceMemberId
      : null;
    const threadBefore =
      await this.sharingService.getCallerWritableThreadOrThrow({
        authContext,
        threadId,
      });

    if (!isDefined(threadBefore.channelId)) {
      throw new AiException(
        'The chat is not in a channel',
        AiExceptionCode.CHAT_THREAD_NOT_IN_CHANNEL,
      );
    }

    await this.prepareChannelCopyWriteOrThrow({
      workspaceId,
      threadId,
      change,
    });

    const channelCopyWrite = this.buildChannelCopyWrite({
      change,
      workspaceMemberId,
      threadIds: [threadId],
      isAssigneeOnly: false,
    });

    if (
      !isCallerInboxKept &&
      isDefined(workspaceMemberId) &&
      (await this.participantService.isFollowing({
        workspaceId,
        workspaceMemberId,
        threadId,
      }))
    ) {
      await this.participantService.updateInboxState({
        workspaceId,
        workspaceMemberId,
        threadIds: [threadId],
        action: change.action,
        snoozedUntil:
          change.action === InboxAction.SNOOZE ? change.snoozedUntil : null,
        writeThread: channelCopyWrite.write,
      });
    } else {
      await this.threadRepository.query(workspaceId, (context) =>
        channelCopyWrite.write({ ...context, threadId }),
      );
    }

    await this.emitChannelCopiesUpdated({
      workspaceId,
      threadsBefore: [threadBefore],
      threadsAfter: channelCopyWrite.threadsAfter,
    });
  }

  // Keeps channelSnoozedUntil: it records what brought the chat back
  async endChannelSnooze({
    workspaceId,
    threadId,
    snoozedUntil,
  }: EndInboxChannelSnoozeJobData): Promise<void> {
    const remainingDelay = computeInboxThreadSnoozeRemainingDelay(snoozedUntil);

    if (remainingDelay > 0) {
      await this.scheduleChannelSnoozeEnd({
        workspaceId,
        threadId,
        snoozedUntil,
        delay: Math.max(
          remainingDelay,
          INBOX_THREAD_SNOOZE_END_RECHECK_MINIMUM_DELAY_MS,
        ),
      });

      return;
    }

    const threadBefore = await this.threadRepository.findOne(workspaceId, {
      where: { id: threadId },
    });

    if (!isDefined(threadBefore)) {
      return;
    }

    // A snooze the channel replaced or cleared since has nothing to end
    const { affected: endedThreadCount } = await this.threadRepository.update(
      workspaceId,
      {
        id: threadId,
        channelSnoozedUntil: snoozedUntil,
        channelArchivedAt: Not(IsNull()),
      },
      { channelArchivedAt: null },
    );

    if (endedThreadCount === 0) {
      return;
    }

    await this.threadRecordEventService.emitThreadUpdated({
      workspaceId,
      threadBefore,
    });
  }

  // Queued before the write, so no saved snooze lacks its end; the end of a
  // snooze that was never saved finds nothing to end
  private async findAssignedChannelThreads({
    threadIds,
    workspaceId,
    workspaceMemberId,
  }: Omit<InboxThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
  }): Promise<InboxThreadWorkspaceEntity[]> {
    if (!(await this.sharingService.hasChannels(workspaceId))) {
      return [];
    }

    return this.threadRepository.find(workspaceId, {
      where: {
        id: In(threadIds),
        assigneeId: workspaceMemberId,
        channelId: Not(IsNull()),
      },
    });
  }

  private async prepareChannelCopyWriteOrThrow({
    change,
    ...args
  }: Pick<InboxThreadAccessArgs, 'workspaceId' | 'threadId'> & {
    change: InboxThreadTriageChange;
  }): Promise<void> {
    if (change.action !== InboxAction.SNOOZE) {
      return;
    }

    if (change.snoozedUntil.getTime() <= Date.now()) {
      throw new AiException(
        'Snooze time must be in the future',
        AiExceptionCode.INVALID_CHAT_THREAD_SNOOZE_TIME,
      );
    }

    await this.scheduleChannelSnoozeEnd({
      workspaceId: args.workspaceId,
      threadId: args.threadId,
      snoozedUntil: change.snoozedUntil.toISOString(),
      delay: Math.max(change.snoozedUntil.getTime() - Date.now(), 0),
    });
  }

  private buildChannelCopyWrite({
    change,
    workspaceMemberId,
    threadIds,
    isAssigneeOnly,
  }: {
    change: InboxThreadTriageChange;
    workspaceMemberId: string | null;
    threadIds: string[];
    isAssigneeOnly: boolean;
  }): {
    write: InboxThreadWriteStep;
    threadsAfter: Map<string, InboxThreadWorkspaceEntity>;
  } {
    const channelThreadIds = new Set(threadIds);
    const threadsAfter = new Map<string, InboxThreadWorkspaceEntity>();
    const channelSnoozedUntil =
      change.action === InboxAction.SNOOZE ? change.snoozedUntil : null;

    const write: InboxThreadWriteStep = async ({
      manager,
      table,
      threadId,
    }) => {
      if (!channelThreadIds.has(threadId)) {
        return;
      }

      const [threadAfter] = await manager.query<InboxThreadWorkspaceEntity[]>(
        `WITH filed_thread AS (
           UPDATE ${table('inboxThread')}
           SET "channelArchivedAt" = $2::timestamptz,
             "channelSnoozedUntil" = $3,
             "updatedAt" = now()
           WHERE id = $1 AND "channelId" IS NOT NULL
             AND (NOT $5::boolean OR "assigneeId" = $4::uuid)
           RETURNING *
         )
         SELECT * FROM filed_thread`,
        [
          threadId,
          change.action === InboxAction.MOVE_TO_INBOX
            ? null
            : computeInboxThreadArchivedAt({
                snoozedUntil: channelSnoozedUntil,
                writtenAt: new Date(),
              }),
          channelSnoozedUntil,
          workspaceMemberId,
          isAssigneeOnly,
        ],
      );

      if (isDefined(threadAfter)) {
        threadsAfter.set(threadId, threadAfter);
      }
    };

    return { write, threadsAfter };
  }

  private async emitChannelCopiesUpdated({
    workspaceId,
    threadsBefore,
    threadsAfter,
  }: {
    workspaceId: string;
    threadsBefore: InboxThreadWorkspaceEntity[];
    threadsAfter: Map<string, InboxThreadWorkspaceEntity>;
  }): Promise<void> {
    await this.threadRecordEventService.emitThreadsUpdated({
      workspaceId,
      threads: threadsBefore.flatMap((before) => {
        const after = threadsAfter.get(before.id);

        return isDefined(after) ? [{ before, after }] : [];
      }),
    });
  }

  private async scheduleChannelSnoozeEnd({
    delay,
    ...data
  }: EndInboxChannelSnoozeJobData & { delay: number }): Promise<void> {
    await this.delayedJobsQueueService.add<EndInboxChannelSnoozeJobData>(
      END_INBOX_CHANNEL_SNOOZE_JOB_NAME,
      data,
      {
        delay,
        ...INBOX_THREAD_SNOOZE_END_JOB_RETRY_OPTIONS,
        workspaceId: data.workspaceId,
        isWorkspaceJob: true,
      },
    );
  }
}
