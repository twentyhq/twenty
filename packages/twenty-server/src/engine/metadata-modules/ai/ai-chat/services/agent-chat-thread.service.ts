import { AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { type RecordInput } from 'src/engine/core-modules/actor/services/actor-from-auth-context.service';
import { isString } from '@sniptt/guards';
import { Injectable, Logger } from '@nestjs/common';

import { AgentChatThreadConversationType } from 'twenty-shared/ai';
import {
  assertIsDefinedOrThrow,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { In, IsNull, Not } from 'typeorm';

import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AgentChatAssistantParticipationService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-assistant-participation.service';
import { AgentChatChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel-access.service';
import { AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { AgentChatThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-participant.service';
import { AgentChatThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-record-event.service';
import { type AgentChatAssistantParticipationArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-assistant-participation-args.type';
import { type AgentChatAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-assistant-participation.type';
import { type AgentChatThreadCreationArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-creation-args.type';
import { type AgentChatThreadCreationResult } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-creation-result.type';
import { type AgentChatThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-access-args.type';
import { type AgentChatThreadActivity } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-activity.type';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { buildInboxThreadActivityValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-activity-values.util';
import { isUniqueViolationError } from 'src/engine/workspace-query-executor/utils/is-unique-violation-error.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { AgentChatChannelEntity } from 'src/engine/metadata-modules/agent-chat-channel/entities/agent-chat-channel.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { throwAgentChatChannelBusy } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-channel-busy.util';
import { lockAgentChatChannelForThreadWriteOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/lock-agent-chat-channel-for-thread-write-or-throw.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';
import { assertAgentChatThreadAssigneeCanReplyOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/assert-agent-chat-thread-assignee-can-reply-or-throw.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { type AgentHistoryStorageContext } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

@Injectable()
export class AgentChatThreadService {
  private readonly logger = new Logger(AgentChatThreadService.name);

  constructor(
    @InjectAgentHistoryRepository('agentChatThread')
    private readonly threadRepository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>,
    private readonly sharingService: AgentChatSharingService,
    private readonly threadRecordEventService: AgentChatThreadRecordEventService,
    private readonly participantService: AgentChatThreadParticipantService,
    private readonly channelAccessService: AgentChatChannelAccessService,
    private readonly threadAccessService: AgentChatThreadAccessService,
    private readonly assistantParticipationService: AgentChatAssistantParticipationService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectWorkspaceScopedRepository(AgentChatChannelEntity)
    private readonly channelRepository: WorkspaceScopedRepository<AgentChatChannelEntity>,
  ) {}

  async createThread(
    args: AgentChatThreadCreationArgs,
  ): Promise<AgentChatThreadWorkspaceEntity> {
    return (await this.createThreadWithParticipation(args)).thread;
  }

  private async createThreadWithParticipation({
    isAssistantMentioned,
    isInitialAssistantParticipant,
    recipientWorkspaceMemberIds,
    mentionedWorkspaceMemberIds,
    shouldApplyAssistantParticipation = true,
    shouldValidateRecipients = false,
    isReplyRequested,
    callerAuthContext,
    ...args
  }: AgentChatThreadCreationArgs): Promise<AgentChatThreadCreationResult> {
    if (isDefined(args.channelId)) {
      assertIsDefinedOrThrow(callerAuthContext);
      await this.channelAccessService.assertCallerChannelAccessOrThrow({
        authContext: callerAuthContext,
        channelId: args.channelId,
      });
    }

    const assistantParticipationInput = {
      workspaceId: args.workspaceId,
      workspaceMemberId: args.workspaceMemberId,
      isAssistantMentioned,
      isInitialAssistantParticipant,
      recipientWorkspaceMemberIds,
      mentionedWorkspaceMemberIds,
      isReplyRequested,
    };
    let participation: AgentChatAssistantParticipation | undefined;
    const createdThread = await this.sharingService.createThread({
      ...args,
      validateThread: shouldValidateRecipients
        ? async ({ thread, transactionScope }) => {
            participation =
              await this.assistantParticipationService.resolveAssistantParticipation(
                {
                  ...assistantParticipationInput,
                  thread,
                  transactionScope,
                  isInitialMessage: true,
                  isUncommittedThread: true,
                },
              );
          }
        : undefined,
    });
    const savedThread = await this.reconcileInitialAssistantParticipation({
      ...assistantParticipationInput,
      thread: createdThread,
      shouldApplyAssistantParticipation,
      participation,
    });

    // Sent first, so the new thread never shows as unread to its owner
    await this.participantService.emitParticipantCreated({
      workspaceId: args.workspaceId,
      workspaceMemberId: args.workspaceMemberId,
      threadId: savedThread.id,
    });

    await this.threadRecordEventService.emitThreadCreated({
      workspaceId: args.workspaceId,
      threadId: savedThread.id,
    });

    return { thread: savedThread, participation };
  }

  private async reconcileInitialAssistantParticipation({
    thread,
    shouldApplyAssistantParticipation,
    participation,
    ...args
  }: Omit<AgentChatThreadAccessArgs, 'threadId'> &
    AgentChatAssistantParticipationArgs & {
      thread: AgentChatThreadWorkspaceEntity;
      shouldApplyAssistantParticipation: boolean;
      participation?: AgentChatAssistantParticipation;
    }): Promise<AgentChatThreadWorkspaceEntity> {
    if (!shouldApplyAssistantParticipation) {
      return thread;
    }

    return this.reconcileAssistantParticipation({
      ...args,
      thread,
      isInitialMessage: true,
      shouldEmitEvent: false,
      participation,
    });
  }

  hasThread({
    workspaceId,
    threadId,
  }: Pick<
    AgentChatThreadAccessArgs,
    'workspaceId' | 'threadId'
  >): Promise<boolean> {
    return this.threadRepository.existsBy(workspaceId, { id: threadId });
  }

  // The client picks a new chat's id, so its first message creates the thread.
  // An existing thread is left for the caller to check access to.
  async createThreadIfMissing({
    threadId,
    title,
    isSubscribed,
    ...args
  }: AgentChatThreadAccessArgs &
    Omit<AgentChatThreadCreationArgs, 'id'>): Promise<
    AgentChatThreadCreationResult | undefined
  > {
    if (await this.hasThread({ workspaceId: args.workspaceId, threadId })) {
      return;
    }

    try {
      return await this.createThreadWithParticipation({
        ...args,
        id: threadId,
        title,
        isSubscribed,
      });
    } catch (error) {
      if (!isUniqueViolationError(error)) {
        throw error;
      }

      return;
    }
  }

  async claimThreadForRun({
    title,
    ...args
  }: AgentChatThreadAccessArgs & { title: string }): Promise<void> {
    const threadBefore = await this.findThread(args);

    if (isDefined(threadBefore)) {
      return this.claimExistingThread({ args, threadBefore });
    }

    if (
      await this.createThreadIfMissing({ ...args, title, isSubscribed: false })
    ) {
      return;
    }

    const threadCreatedMeanwhile = await this.findThread(args);

    if (isDefined(threadCreatedMeanwhile)) {
      await this.claimExistingThread({
        args,
        threadBefore: threadCreatedMeanwhile,
      });
    }
  }

  private findThread(
    args: Pick<AgentChatThreadAccessArgs, 'workspaceId' | 'threadId'>,
  ): Promise<AgentChatThreadWorkspaceEntity | null> {
    return this.threadRepository.findOne(args.workspaceId, {
      where: { id: args.threadId },
    });
  }

  private async claimExistingThread({
    args,
    threadBefore,
  }: {
    args: AgentChatThreadAccessArgs;
    threadBefore: AgentChatThreadWorkspaceEntity;
  }): Promise<void> {
    if (!isDefined(threadBefore.workspaceMemberId)) {
      const isThreadClaimed =
        await this.sharingService.claimUnownedThreadForRun(args);

      if (isThreadClaimed) {
        await this.participantService.emitParticipantCreated(args);
        await this.threadRecordEventService.emitThreadUpdated({
          workspaceId: args.workspaceId,
          threadBefore,
        });
      }
    }

    if (isDefined(threadBefore.deletedAt)) {
      await this.restoreDeletedThread({ args, threadBefore });
    }
  }

  async restoreThread(
    args: AgentChatThreadAccessArgs,
  ): Promise<AgentChatThreadWorkspaceEntity> {
    const threadBefore = await this.findThread(args);

    return this.restoreDeletedThread({ args, threadBefore });
  }

  async restoreDirectMessageThread({
    workspaceId,
    thread,
  }: {
    workspaceId: string;
    thread: AgentChatThreadWorkspaceEntity;
  }): Promise<void> {
    await this.threadRepository.restore(workspaceId, {
      id: thread.id,
      conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
    });

    await this.threadRecordEventService.emitThreadUpdated({
      workspaceId,
      threadBefore: thread,
      action: DatabaseEventAction.RESTORED,
    });
  }

  private async restoreDeletedThread({
    args,
    threadBefore,
  }: {
    args: AgentChatThreadAccessArgs;
    threadBefore: AgentChatThreadWorkspaceEntity | null;
  }): Promise<AgentChatThreadWorkspaceEntity> {
    const thread = await this.sharingService.restoreThreadWithAccess({
      ...args,
      threadBefore,
    });

    if (isDefined(threadBefore)) {
      await this.threadRecordEventService.emitThreadUpdated({
        workspaceId: args.workspaceId,
        threadBefore,
        threadAfter: thread,
        action: DatabaseEventAction.RESTORED,
      });
    }

    return thread;
  }

  async defaultCreatedThreadsOwnerToCreator({
    authContext,
    records,
    isUpsert,
  }: {
    authContext: WorkspaceAuthContext;
    records: RecordInput[];
    isUpsert: boolean;
  }): Promise<RecordInput[]> {
    if (!isUserAuthContext(authContext)) {
      return records;
    }

    const existingThreadIds = isUpsert
      ? await this.findExistingThreadIds({
          workspaceId: authContext.workspace.id,
          threadIds: records.map(({ id }) => id).filter(isString),
        })
      : new Set<string>();

    return records.map((record) => {
      const isUpdatingExistingThread =
        isString(record.id) && existingThreadIds.has(record.id);

      if (isDefined(record.workspaceMemberId) || isUpdatingExistingThread) {
        return record;
      }

      return { ...record, workspaceMemberId: authContext.workspaceMemberId };
    });
  }

  private async findExistingThreadIds({
    workspaceId,
    threadIds,
  }: {
    workspaceId: string;
    threadIds: string[];
  }): Promise<Set<string>> {
    if (!isNonEmptyArray(threadIds)) {
      return new Set();
    }

    const threads = await this.threadRepository.find(workspaceId, {
      select: ['id'],
      where: { id: In(threadIds) },
      withDeleted: true,
    });

    return new Set(threads.map(({ id }) => id));
  }

  // owned threads are skipped so an upsert cannot reassign them
  async assignCreatedThreadsToCreator({
    authContext,
    threadIds,
  }: {
    authContext: WorkspaceAuthContext;
    threadIds: string[];
  }): Promise<void> {
    if (!isUserAuthContext(authContext) || !isNonEmptyArray(threadIds)) {
      return;
    }

    const workspaceId = authContext.workspace.id;
    const { workspaceMemberId } = authContext;
    const unassignedThreadCriteria = { workspaceMemberId: IsNull() };

    const threadsBefore = await this.threadRepository.find(workspaceId, {
      where: [
        { id: In(threadIds), ...unassignedThreadCriteria },
        { id: In(threadIds), workspaceMemberId, lastActivityAt: IsNull() },
      ],
    });

    if (!isNonEmptyArray(threadsBefore)) {
      return;
    }

    const { generatedMaps: assignedThreads } =
      await this.threadRepository.update(
        workspaceId,
        {
          id: In(threadsBefore.map(({ id }) => id)),
          ...unassignedThreadCriteria,
        },
        { workspaceMemberId },
      );

    const assignedThreadIds: string[] = [
      ...threadsBefore
        .filter((thread) => thread.workspaceMemberId === workspaceMemberId)
        .map(({ id }) => id),
      ...assignedThreads.map(({ id }) => id),
    ];

    if (!isNonEmptyArray(assignedThreadIds)) {
      return;
    }

    const setUpThreadIds =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        (transactionScope) =>
          this.sharingService.setUpCreatedThreadsInboxState({
            transactionScope,
            workspaceId,
            workspaceMemberId,
            threadIds: assignedThreadIds,
            isAssignedToOwner:
              classifyWorkspaceAuthContext(authContext)?.kind === 'userSession',
          }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    const assignedThreadRecords = await this.threadRepository.find(
      workspaceId,
      {
        where: { id: In(assignedThreadIds) },
      },
    );
    const threadsAfter: AgentChatThreadWorkspaceEntity[] = [];

    for (const thread of assignedThreadRecords) {
      const reconciledThread = await this.reconcileAssistantParticipation({
        workspaceId,
        workspaceMemberId,
        thread,
        isInitialMessage: true,
        shouldEmitEvent: false,
      });

      threadsAfter.push(reconciledThread);
    }

    // Sent first, so a new thread never shows as unread to its creator
    for (const threadId of setUpThreadIds) {
      await this.participantService.emitParticipantCreated({
        workspaceId,
        workspaceMemberId,
        threadId,
      });
    }

    for (const threadAfter of threadsAfter) {
      const threadBefore = threadsBefore.find(
        ({ id }) => id === threadAfter.id,
      );

      if (!isDefined(threadBefore)) {
        continue;
      }

      await this.threadRecordEventService.emitThreadUpdated({
        workspaceId,
        threadBefore,
        threadAfter,
      });
    }
  }

  async findWritableThread(args: AgentChatThreadAccessArgs) {
    try {
      return await this.getWritableThread(args);
    } catch (error) {
      if (
        error instanceof AiException &&
        error.code === AiExceptionCode.THREAD_NOT_FOUND
      ) {
        return null;
      }
      throw error;
    }
  }

  async getWritableThread(args: AgentChatThreadAccessArgs) {
    return this.sharingService.getThreadWithAccess({
      ...args,
      operationType: 'update',
    });
  }

  async notifyThreadActivityUpdated({
    threadId,
    workspaceMemberId,
    workspaceId,
    text,
  }: {
    threadId: string;
    workspaceMemberId: string;
    workspaceId: string;
    text: string | null;
  }): Promise<void> {
    const thread = await this.getWritableThread({
      threadId,
      workspaceMemberId,
      workspaceId,
    });

    // Conversations sort by last activity, so a message moves its conversation
    // to the top when it is sent, not only once the turn ends
    const activity = await this.participantService.recordMemberActivity({
      threadId,
      workspaceMemberId,
      workspaceId,
      text,
    });

    await this.emitThreadActivityUpdated({ workspaceId, thread, activity });
  }

  private async reconcileAssistantParticipation({
    shouldEmitEvent,
    participation: providedParticipation,
    ...args
  }: Omit<AgentChatThreadAccessArgs, 'threadId'> &
    AgentChatAssistantParticipationArgs & {
      thread: AgentChatThreadWorkspaceEntity;
      isInitialMessage: boolean;
      shouldEmitEvent: boolean;
      participation?: AgentChatAssistantParticipation;
    }): Promise<AgentChatThreadWorkspaceEntity> {
    const participation =
      providedParticipation ??
      (await this.assistantParticipationService.resolveAssistantParticipation(
        args,
      ));

    await this.assistantParticipationService.persistAssistantParticipation({
      workspaceId: args.workspaceId,
      thread: args.thread,
      participation,
      shouldEmitEvent,
    });

    return {
      ...args.thread,
      isAssistantParticipant: participation.isAssistantParticipant,
    };
  }

  // An assignee who could not reply is given edit access, as Front lets an
  // assignment reach a conversation the assignee could not see. A former
  // assignee keeps following the chat.
  async assign({
    assigneeWorkspaceMemberId,
    ...args
  }: AgentChatThreadAccessArgs & {
    assigneeWorkspaceMemberId: string | null;
  }): Promise<void> {
    const thread = await this.getWritableThread(args);

    if (
      isDefined(assigneeWorkspaceMemberId) &&
      assigneeWorkspaceMemberId !== args.workspaceMemberId
    ) {
      const [assigneeWhoCanReply] =
        await this.sharingService.findMembersWhoCanReply({
          workspaceId: args.workspaceId,
          threadId: thread.id,
          memberIds: [assigneeWorkspaceMemberId],
        });

      assertAgentChatThreadAssigneeCanReplyOrThrow(
        isDefined(assigneeWhoCanReply),
      );
    }

    await this.setAssigneeOrThrow({
      workspaceId: args.workspaceId,
      thread,
      assigneeWorkspaceMemberId,
      assignerWorkspaceMemberId: args.workspaceMemberId,
    });
  }

  async assertCanBeAssignedOrThrow({
    workspaceId,
    workspaceMemberId,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
  }): Promise<void> {
    const memberIdsWithAiAccess =
      await this.sharingService.findParticipantIdsWithAiAccess({
        workspaceId,
        memberIds: [workspaceMemberId],
      });

    assertAgentChatThreadAssigneeCanReplyOrThrow(
      memberIdsWithAiAccess.has(workspaceMemberId),
    );
  }

  async setAssigneeOrThrow({
    workspaceId,
    thread,
    assigneeWorkspaceMemberId,
    assignerWorkspaceMemberId,
  }: {
    workspaceId: string;
    thread: AgentChatThreadWorkspaceEntity;
    assigneeWorkspaceMemberId: string | null;
    assignerWorkspaceMemberId?: string;
  }): Promise<AgentChatThreadWorkspaceEntity> {
    const writeAssignment = async ({
      manager,
      table,
    }: Pick<
      AgentHistoryStorageContext,
      'manager' | 'table'
    >): Promise<void> => {
      const assignedThreadIds = await manager.query<{ id: string }[]>(
        `WITH assigned_thread AS (
           UPDATE ${table('agentChatThread')}
           SET "assigneeId" = $2::uuid,
             "updatedAt" = now(),
             "writerWorkspaceMemberIds" = CASE
               WHEN $2::uuid IS NULL
                 OR $2::uuid = "workspaceMemberId"
                 OR $2::uuid::text = ANY(COALESCE("writerWorkspaceMemberIds", '{}'))
               THEN "writerWorkspaceMemberIds"
               ELSE array_append(COALESCE("writerWorkspaceMemberIds", '{}'), $2::uuid::text)
             END
           WHERE id = $1
           RETURNING id
         )
         SELECT id FROM assigned_thread`,
        [thread.id, assigneeWorkspaceMemberId],
      );

      if (assignedThreadIds.length !== 1) {
        throwAgentChatThreadNotFound();
      }
    };

    if (isDefined(assigneeWorkspaceMemberId)) {
      await this.participantService.markAsAssigned({
        workspaceId,
        threadId: thread.id,
        workspaceMemberId: assigneeWorkspaceMemberId,
        isSelfAssigned: assigneeWorkspaceMemberId === assignerWorkspaceMemberId,
        writeAssignment,
      });
    } else {
      await this.threadRepository.query(workspaceId, writeAssignment);
    }

    const threadAfter =
      (await this.threadRepository.findOne(workspaceId, {
        where: { id: thread.id },
      })) ?? throwAgentChatThreadNotFound();

    await this.threadRecordEventService.emitThreadUpdated({
      workspaceId,
      threadBefore: thread,
      threadAfter,
      workspaceMemberId: assignerWorkspaceMemberId,
    });

    return threadAfter;
  }

  async moveToChannel({
    channelId,
    authContext,
    threadId,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadId: string;
    channelId: string | null;
  }): Promise<void> {
    const workspaceId = authContext.workspace.id;
    const thread = await this.sharingService.getCallerWritableThreadOrThrow({
      authContext,
      threadId,
    });

    if (
      thread.conversationType ===
        AgentChatThreadConversationType.DIRECT_MESSAGE &&
      isDefined(channelId)
    ) {
      return throwAgentChatThreadNotFound();
    }

    if (isDefined(channelId)) {
      await this.channelAccessService.assertCallerChannelAccessOrThrow({
        authContext,
        channelId,
      });
    }

    if ((thread.channelId ?? null) === channelId) {
      return;
    }

    await this.writeThreadChannel({ workspaceId, thread, channelId });
  }

  async fileThreadInChannel({
    workspaceId,
    threadId,
    channelId,
  }: {
    workspaceId: string;
    threadId: string;
    channelId: string;
  }): Promise<void> {
    const thread =
      (await this.threadRepository.findOne(workspaceId, {
        where: { id: threadId },
      })) ?? throwAgentChatThreadNotFound();

    if (isDefined(thread.channelId)) {
      return;
    }

    await this.writeThreadChannel({ workspaceId, thread, channelId });
  }

  private async writeThreadChannel({
    workspaceId,
    thread,
    channelId,
  }: {
    workspaceId: string;
    thread: AgentChatThreadWorkspaceEntity;
    channelId: string | null;
  }): Promise<void> {
    const threadId = thread.id;
    // Owner re-checked in the UPDATE: removing a member clears it on their channel chats
    const movedThreadIds =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        async (transactionScope) => {
          if (isDefined(channelId)) {
            await lockAgentChatChannelForThreadWriteOrThrow({
              transactionScope,
              channelRepository: this.channelRepository,
              workspaceId: workspaceId,
              channelId,
            });
          }

          const threadRepository =
            transactionScope.getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
              'inboxThread',
              { shouldSkipEventEmission: true },
            );
          const currentThread = await threadRepository.findOne({
            select: ['channelId', 'workspaceMemberId'],
            where: { id: threadId },
          });

          if (!isDefined(currentThread)) {
            return throwAgentChatThreadNotFound();
          }

          if (
            !isDefined(channelId) &&
            !isDefined(currentThread.workspaceMemberId)
          ) {
            return [];
          }

          const sourceChannelId = currentThread.channelId ?? null;
          const { generatedMaps: movedThreads } = await threadRepository.update(
            {
              id: threadId,
              channelId: sourceChannelId ?? IsNull(),
              ...(isDefined(channelId)
                ? {}
                : { workspaceMemberId: Not(IsNull()) }),
            },
            {
              channelId,
              channelArchivedAt: null,
              channelSnoozedUntil: null,
            },
          );

          if (!isNonEmptyArray(movedThreads)) {
            return throwAgentChatChannelBusy();
          }

          const movedThreadIds: string[] = movedThreads.map(({ id }) => id);

          await this.threadAccessService.recomputeThreadsAccess({
            workspaceId,
            threadIds: movedThreadIds,
            participantIds: [],
            transactionScope,
          });

          return movedThreadIds;
        },
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    if (movedThreadIds.length === 0) {
      throw new AiException(
        'A chat without an owner cannot leave its channel',
        AiExceptionCode.CHAT_THREAD_CANNOT_LEAVE_CHANNEL,
      );
    }

    await this.threadRecordEventService.emitThreadUpdated({
      workspaceId,
      threadBefore: thread,
    });
  }

  async moveOwnThreadToChannel({
    thread,
    channelId,
    callerAuthContext,
    ...args
  }: AgentChatThreadAccessArgs & {
    thread: AgentChatThreadWorkspaceEntity;
    channelId: string | null;
    callerAuthContext: AgentInboxCallerAuthContext;
  }): Promise<AgentChatThreadWorkspaceEntity> {
    if (
      thread.workspaceMemberId !== args.workspaceMemberId ||
      (thread.channelId ?? null) === channelId
    ) {
      return thread;
    }

    if (isDefined(channelId)) {
      await this.channelAccessService.assertCallerChannelAccessOrThrow({
        authContext: callerAuthContext,
        channelId,
      });
    }

    await this.moveToChannel({
      threadId: args.threadId,
      channelId,
      authContext: await this.sharingService.getAuthContextOrThrow(args),
    });

    return this.getWritableThread(args);
  }

  // Activity no member wrote, such as an agent turn or an application's
  // message, leaves the chat unread for everyone
  async recordThreadActivity({
    workspaceId,
    threadId,
    text,
    threadBefore,
  }: {
    workspaceId: string;
    threadId: string;
    text: string | null;
    // Read before the message was written, so the event carries what the
    // message changed, such as a question now waiting on the member
    threadBefore?: AgentChatThreadWorkspaceEntity;
  }): Promise<void> {
    const thread =
      threadBefore ??
      (await this.threadRepository.findOne(workspaceId, {
        where: { id: threadId },
      }));

    if (!isDefined(thread)) {
      return;
    }

    const { affected: updatedThreadCount } = await this.threadRepository.update(
      workspaceId,
      { id: threadId },
      buildInboxThreadActivityValues({ text }),
    );

    if (updatedThreadCount === 0) {
      return;
    }

    const recordedActivity = await this.threadRepository.findOne(workspaceId, {
      select: [
        'lastActivityAt',
        'updatedAt',
        'lastMessageText',
        'lastMessageSenderWorkspaceMemberId',
        'writerWorkspaceMemberIds',
        'pendingQuestionMessageId',
      ],
      where: { id: threadId },
    });

    if (!isDefined(recordedActivity)) {
      return;
    }

    await this.threadRecordEventService.emitThreadUpdated({
      workspaceId,
      threadBefore: thread,
      threadAfter: { ...thread, ...recordedActivity },
    });
  }

  // Open chat lists reorder and bring the chat back from these events
  private async emitThreadActivityUpdated({
    workspaceId,
    thread,
    activity: { lastActivityAt, updatedAt, ...recordedColumns },
  }: {
    workspaceId: string;
    thread: AgentChatThreadWorkspaceEntity;
    activity: AgentChatThreadActivity;
  }): Promise<void> {
    await this.threadRecordEventService.emitThreadUpdated({
      workspaceId,
      threadBefore: thread,
      threadAfter: {
        ...thread,
        ...recordedColumns,
        lastActivityAt: lastActivityAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      },
    });
  }
}
