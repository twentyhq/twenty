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
import { type AgentChatThreadWriteStep } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-write-step.type';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { buildAgentChatThreadTriageChange } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-thread-triage-change.util';
import { computeInboxThreadArchivedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-archived-at.util';
import { computeInboxThreadSnoozeRemainingDelay } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-snooze-remaining-delay.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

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
    private readonly workspaceOrmManager: WorkspaceOrmManager,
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

    for (const thread of assignedChannelThreads) {
      await this.prepareChannelCopyWriteOrThrow({
        ...memberArgs,
        threadId: thread.id,
        change,
      });
    }

    const channelCopyWrite = this.buildChannelCopyWrite({
      change,
      threadIds: assignedChannelThreads.map(({ id }) => id),
      assigneeWorkspaceMemberId: memberArgs.workspaceMemberId,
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

  async applyToChannelCopy({
    change,
    authContext,
    threadId,
    isCallerInboxKept = false,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadId: string;
    change: AgentChatThreadTriageChange;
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
      threadIds: [threadId],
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
          change.action === AgentChatInboxAction.SNOOZE
            ? change.snoozedUntil
            : null,
        writeThread: channelCopyWrite.write,
      });
    } else {
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        (scope) => channelCopyWrite.write({ scope, threadId }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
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

  private async prepareChannelCopyWriteOrThrow({
    change,
    ...args
  }: Pick<AgentChatThreadAccessArgs, 'workspaceId' | 'threadId'> & {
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

    await this.scheduleChannelSnoozeEnd({
      workspaceId: args.workspaceId,
      threadId: args.threadId,
      snoozedUntil: change.snoozedUntil.toISOString(),
      delay: Math.max(change.snoozedUntil.getTime() - Date.now(), 0),
    });
  }

  private buildChannelCopyWrite({
    change,
    threadIds,
    assigneeWorkspaceMemberId,
  }: {
    change: AgentChatThreadTriageChange;
    threadIds: string[];
    assigneeWorkspaceMemberId?: string;
  }): {
    write: AgentChatThreadWriteStep;
    threadsAfter: Map<string, AgentChatThreadWorkspaceEntity>;
  } {
    const channelThreadIds = new Set(threadIds);
    const threadsAfter = new Map<string, AgentChatThreadWorkspaceEntity>();
    const channelSnoozedUntil =
      change.action === AgentChatInboxAction.SNOOZE
        ? change.snoozedUntil
        : null;

    const write: AgentChatThreadWriteStep = async ({ scope, threadId }) => {
      if (!channelThreadIds.has(threadId)) {
        return;
      }

      const threadRepository =
        scope.getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
          'inboxThread',
          { shouldSkipEventEmission: true },
        );
      const { generatedMaps: filedThreads } = await threadRepository.update(
        {
          id: threadId,
          channelId: Not(IsNull()),
          ...(isDefined(assigneeWorkspaceMemberId)
            ? { assigneeId: assigneeWorkspaceMemberId }
            : {}),
        },
        {
          channelArchivedAt:
            change.action === AgentChatInboxAction.MOVE_TO_INBOX
              ? null
              : (computeInboxThreadArchivedAt({
                  snoozedUntil: channelSnoozedUntil,
                  writtenAt: new Date(),
                })?.toISOString() ?? null),
          channelSnoozedUntil: channelSnoozedUntil?.toISOString() ?? null,
        },
      );

      if (!isNonEmptyArray(filedThreads)) {
        return;
      }

      const threadAfter = await threadRepository.findOne({
        where: { id: threadId },
        withDeleted: true,
      });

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
