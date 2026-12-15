import { msg } from '@lingui/core/macro';
import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In, IsNull, Not } from 'typeorm';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { AGENT_CHAT_THREAD_SNOOZE_END_JOB_RETRY_OPTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-snooze-end-job-retry-options.constant';
import { AGENT_CHAT_THREAD_SNOOZE_END_RECHECK_MINIMUM_DELAY_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-snooze-end-recheck-minimum-delay-ms.constant';
import { type AgentChatThreadParticipantDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-thread-participant.dto';
import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { END_AGENT_CHAT_CHANNEL_SNOOZE_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-agent-chat-channel-snooze-job-name.constant';
import { type EndAgentChatChannelSnoozeJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-agent-chat-channel-snooze-job.types';
import { AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { AgentChatThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-participant.service';
import { AgentChatThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-record-event.service';
import { type AgentChatThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-access-args.type';
import { type AgentChatThreadTriageChange } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-triage-change.type';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { buildAgentChatThreadTriageChange } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-thread-triage-change.util';
import { computeInboxThreadArchivedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-archived-at.util';
import { computeInboxThreadSnoozeRemainingDelay } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-snooze-remaining-delay.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { type AgentHistoryStorageContext } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

// Channel actions write the shared copy, and the actor's if they follow.
// Personal actions write the actor's, and the shared one for the assignee.
@Injectable()
export class AgentChatThreadTriageService {
  constructor(
    @InjectAgentHistoryRepository('agentChatThread')
    private readonly threadRepository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>,
    private readonly sharingService: AgentChatSharingService,
    private readonly participantService: AgentChatThreadParticipantService,
    private readonly threadRecordEventService: AgentChatThreadRecordEventService,
    @InjectMessageQueue(MessageQueue.delayedJobsQueue)
    private readonly delayedJobsQueueService: MessageQueueService,
  ) {}

  async updateInboxState({
    threadIds,
    action,
    snoozedUntil,
    isArchivedOnlyIfFollowing,
    ...memberArgs
  }: Omit<AgentChatThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
    action: AgentChatInboxAction;
    snoozedUntil: Date | null;
    isArchivedOnlyIfFollowing?: boolean;
  }): Promise<AgentChatThreadParticipantDTO[]> {
    const change = buildAgentChatThreadTriageChange({ action, snoozedUntil });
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

    const assignedChannelThreadIds = assignedChannelThreads.map(({ id }) => id);

    await this.prepareChannelCopyWritesOrThrow({
      workspaceId: memberArgs.workspaceId,
      threadIds: assignedChannelThreadIds,
      change,
    });

    const channelCopyWrite = this.buildChannelCopyWrite({
      change,
      workspaceMemberId: memberArgs.workspaceMemberId,
      threadIds: assignedChannelThreadIds,
      isAssigneeOnly: true,
    });

    const participants = await this.participantService.updateInboxState({
      ...memberArgs,
      threadIds,
      action,
      snoozedUntil,
      writeChannelCopies: channelCopyWrite.write,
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
        throwAgentChatThreadNotFound();
      }
    }

    for (const workspaceMemberId of uniqueWorkspaceMemberIds) {
      await this.updateInboxState({
        workspaceId,
        workspaceMemberId,
        threadIds: [threadId],
        action: AgentChatInboxAction.ARCHIVE,
        snoozedUntil: null,
        isArchivedOnlyIfFollowing: true,
      });
    }
  }

  async applyToChannelCopies({
    action,
    snoozedUntil = null,
    authContext,
    threadIds,
    isCallerInboxKept = false,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadIds: string[];
    action: AgentChatInboxAction;
    snoozedUntil?: Date | null;
    isCallerInboxKept?: boolean;
  }): Promise<void> {
    const change = buildAgentChatThreadTriageChange({ action, snoozedUntil });

    if (!isDefined(change)) {
      throw new AiException(
        'A channel only takes archiving, moving to the inbox, or snoozing until a time',
        AiExceptionCode.INVALID_AGENT_INPUT,
        {
          userFriendlyMessage: msg`Only Done, Move to inbox and Snooze with a time apply to a channel.`,
        },
      );
    }

    const workspaceId = authContext.workspace.id;
    const workspaceMemberId = isUserAuthContext(authContext)
      ? authContext.workspaceMemberId
      : null;
    const uniqueThreadIds = [...new Set(threadIds)].sort();
    const threadsBefore =
      await this.sharingService.getCallerWritableThreadsOrThrow({
        authContext,
        threadIds: uniqueThreadIds,
      });

    if (threadsBefore.some(({ channelId }) => !isDefined(channelId))) {
      throw new AiException(
        'The chat is not in a channel',
        AiExceptionCode.CHAT_THREAD_NOT_IN_CHANNEL,
      );
    }

    const followedThreadIds =
      !isCallerInboxKept && isDefined(workspaceMemberId)
        ? await this.participantService.findFollowedThreadIds({
            workspaceId,
            workspaceMemberId,
            threadIds: uniqueThreadIds,
          })
        : new Set<string>();

    await this.prepareChannelCopyWritesOrThrow({
      workspaceId,
      threadIds: uniqueThreadIds,
      change,
    });

    const channelCopyWrite = this.buildChannelCopyWrite({
      change,
      workspaceMemberId,
      threadIds: uniqueThreadIds,
      isAssigneeOnly: false,
    });

    if (isDefined(workspaceMemberId) && followedThreadIds.size > 0) {
      await this.participantService.updateInboxState({
        workspaceId,
        workspaceMemberId,
        threadIds: uniqueThreadIds.filter((threadId) =>
          followedThreadIds.has(threadId),
        ),
        action: change.action,
        snoozedUntil:
          change.action === AgentChatInboxAction.SNOOZE
            ? change.snoozedUntil
            : null,
        writeChannelCopies: channelCopyWrite.write,
      });
    } else {
      await this.threadRepository.query(workspaceId, channelCopyWrite.write);
    }

    await this.emitChannelCopiesUpdated({
      workspaceId,
      threadsBefore,
      threadsAfter: channelCopyWrite.threadsAfter,
    });
  }

  // Keeps channelSnoozedUntil: it records what brought the chat back
  async endChannelSnooze({
    workspaceId,
    threadId,
    snoozedUntil,
  }: EndAgentChatChannelSnoozeJobData): Promise<void> {
    const remainingDelay = computeInboxThreadSnoozeRemainingDelay(snoozedUntil);

    if (remainingDelay > 0) {
      await this.scheduleChannelSnoozeEnd({
        workspaceId,
        threadId,
        snoozedUntil,
        delay: Math.max(
          remainingDelay,
          AGENT_CHAT_THREAD_SNOOZE_END_RECHECK_MINIMUM_DELAY_MS,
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
  }: Omit<AgentChatThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
  }): Promise<AgentChatThreadWorkspaceEntity[]> {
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

  private async prepareChannelCopyWritesOrThrow({
    change,
    workspaceId,
    threadIds,
  }: Pick<AgentChatThreadAccessArgs, 'workspaceId'> & {
    threadIds: string[];
    change: AgentChatThreadTriageChange;
  }): Promise<void> {
    if (change.action !== AgentChatInboxAction.SNOOZE) {
      return;
    }

    if (change.snoozedUntil.getTime() <= Date.now()) {
      throw new AiException(
        'Snooze time must be in the future',
        AiExceptionCode.INVALID_CHAT_THREAD_SNOOZE_TIME,
      );
    }

    for (const threadId of threadIds) {
      await this.scheduleChannelSnoozeEnd({
        workspaceId,
        threadId,
        snoozedUntil: change.snoozedUntil.toISOString(),
        delay: Math.max(change.snoozedUntil.getTime() - Date.now(), 0),
      });
    }
  }

  private buildChannelCopyWrite({
    change,
    workspaceMemberId,
    threadIds,
    isAssigneeOnly,
  }: {
    change: AgentChatThreadTriageChange;
    workspaceMemberId: string | null;
    threadIds: string[];
    isAssigneeOnly: boolean;
  }): {
    write: (context: AgentHistoryStorageContext) => Promise<void>;
    threadsAfter: Map<string, AgentChatThreadWorkspaceEntity>;
  } {
    const threadsAfter = new Map<string, AgentChatThreadWorkspaceEntity>();
    const channelSnoozedUntil =
      change.action === AgentChatInboxAction.SNOOZE
        ? change.snoozedUntil
        : null;

    const write = async ({ manager, table }: AgentHistoryStorageContext) => {
      if (!isNonEmptyArray(threadIds)) {
        return;
      }

      const filedThreads = await manager.query<
        AgentChatThreadWorkspaceEntity[]
      >(
        `WITH locked_thread AS MATERIALIZED (
           SELECT id FROM ${table('agentChatThread')}
           WHERE id = ANY($1::uuid[]) AND "channelId" IS NOT NULL
             AND (NOT $5::boolean OR "assigneeId" = $4::uuid)
           ORDER BY id
           FOR UPDATE
         ),
         filed_thread AS (
           UPDATE ${table('agentChatThread')} AS thread
           SET "channelArchivedAt" = $2::timestamptz,
             "channelSnoozedUntil" = $3,
             "updatedAt" = now()
           FROM locked_thread
           WHERE thread.id = locked_thread.id
           RETURNING thread.*
         )
         SELECT * FROM filed_thread`,
        [
          threadIds,
          change.action === AgentChatInboxAction.MOVE_TO_INBOX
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

      for (const filedThread of filedThreads) {
        threadsAfter.set(filedThread.id, filedThread);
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
    threadsBefore: AgentChatThreadWorkspaceEntity[];
    threadsAfter: Map<string, AgentChatThreadWorkspaceEntity>;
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
  }: EndAgentChatChannelSnoozeJobData & { delay: number }): Promise<void> {
    await this.delayedJobsQueueService.add<EndAgentChatChannelSnoozeJobData>(
      END_AGENT_CHAT_CHANNEL_SNOOZE_JOB_NAME,
      data,
      {
        delay,
        ...AGENT_CHAT_THREAD_SNOOZE_END_JOB_RETRY_OPTIONS,
        workspaceId: data.workspaceId,
        isWorkspaceJob: true,
      },
    );
  }
}
