import { InboxThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-access.service';
import { type RecordInput } from 'src/engine/core-modules/actor/services/actor-from-auth-context.service';
import { isString } from '@sniptt/guards';
import { Injectable, Logger } from '@nestjs/common';

import { InboxThreadConversationType } from 'twenty-shared/ai';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import {
  assertIsDefinedOrThrow,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { In, IsNull, Not } from 'typeorm';

import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { InboxAssistantParticipationService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-participation.service';
import { InboxChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-access.service';
import { InboxParticipantWriterService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-participant-writer.service';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant.service';
import { InboxThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-record-event.service';
import { type InboxAssistantParticipationArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation-args.type';
import { type InboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation.type';
import { type InboxThreadCreationArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-creation-args.type';
import { type InboxThreadCreationResult } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-creation-result.type';
import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';
import { type InboxThreadActivity } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-activity.type';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { buildInboxThreadActivityValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-activity-values.util';
import { isUniqueViolationError } from 'src/engine/workspace-query-executor/utils/is-unique-violation-error.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { throwInboxChannelBusy } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-channel-busy.util';
import { lockInboxChannelForThreadWriteOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/lock-inbox-channel-for-thread-write-or-throw.util';
import { throwInboxThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-thread-not-found.util';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';
import { assertInboxThreadAssigneeCanReplyOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/assert-inbox-thread-assignee-can-reply-or-throw.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

@Injectable()
export class InboxThreadService {
  private readonly logger = new Logger(InboxThreadService.name);

  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    private readonly sharingService: InboxSharingService,
    private readonly threadRecordEventService: InboxThreadRecordEventService,
    private readonly participantService: InboxThreadParticipantService,
    private readonly participantWriterService: InboxParticipantWriterService,
    private readonly channelAccessService: InboxChannelAccessService,
    private readonly threadAccessService: InboxThreadAccessService,
    private readonly assistantParticipationService: InboxAssistantParticipationService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectWorkspaceScopedRepository(InboxChannelEntity)
    private readonly channelRepository: WorkspaceScopedRepository<InboxChannelEntity>,
  ) {}

  async createThread(
    args: InboxThreadCreationArgs,
  ): Promise<InboxThreadWorkspaceEntity> {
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
  }: InboxThreadCreationArgs): Promise<InboxThreadCreationResult> {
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
    let participation: InboxAssistantParticipation | undefined;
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
  }: Omit<InboxThreadAccessArgs, 'threadId'> &
    InboxAssistantParticipationArgs & {
      thread: InboxThreadWorkspaceEntity;
      shouldApplyAssistantParticipation: boolean;
      participation?: InboxAssistantParticipation;
    }): Promise<InboxThreadWorkspaceEntity> {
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
    InboxThreadAccessArgs,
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
  }: InboxThreadAccessArgs & Omit<InboxThreadCreationArgs, 'id'>): Promise<
    InboxThreadCreationResult | undefined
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
  }: InboxThreadAccessArgs & { title: string }): Promise<void> {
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
    args: Pick<InboxThreadAccessArgs, 'workspaceId' | 'threadId'>,
  ): Promise<InboxThreadWorkspaceEntity | null> {
    return this.threadRepository.findOne(args.workspaceId, {
      where: { id: args.threadId },
    });
  }

  private async claimExistingThread({
    args,
    threadBefore,
  }: {
    args: InboxThreadAccessArgs;
    threadBefore: InboxThreadWorkspaceEntity;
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
    args: InboxThreadAccessArgs,
  ): Promise<InboxThreadWorkspaceEntity> {
    const threadBefore = await this.findThread(args);

    return this.restoreDeletedThread({ args, threadBefore });
  }

  async restoreDirectMessageThread({
    workspaceId,
    thread,
  }: {
    workspaceId: string;
    thread: InboxThreadWorkspaceEntity;
  }): Promise<void> {
    await this.threadRepository.restore(workspaceId, {
      id: thread.id,
      conversationType: InboxThreadConversationType.DIRECT_MESSAGE,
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
    args: InboxThreadAccessArgs;
    threadBefore: InboxThreadWorkspaceEntity | null;
  }): Promise<InboxThreadWorkspaceEntity> {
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
    const threadsAfter: InboxThreadWorkspaceEntity[] = [];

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

  async findWritableThread(args: InboxThreadAccessArgs) {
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

  async getWritableThread(args: InboxThreadAccessArgs) {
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
  }: Omit<InboxThreadAccessArgs, 'threadId'> &
    InboxAssistantParticipationArgs & {
      thread: InboxThreadWorkspaceEntity;
      isInitialMessage: boolean;
      shouldEmitEvent: boolean;
      participation?: InboxAssistantParticipation;
    }): Promise<InboxThreadWorkspaceEntity> {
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
  async assignBatch({
    authContext,
    threadIds,
    assigneeWorkspaceMemberId,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadIds: string[];
    assigneeWorkspaceMemberId: string | null;
  }): Promise<number> {
    const uniqueThreadIds = [...new Set(threadIds)];

    if (uniqueThreadIds.length > QUERY_MAX_RECORDS) {
      throw new AiException(
        `Cannot assign more than ${QUERY_MAX_RECORDS} threads at once`,
        AiExceptionCode.TOO_MANY_CHAT_THREADS_TO_ASSIGN,
      );
    }

    const writableThreads = await this.sharingService.findCallerWritableThreads(
      {
        authContext,
        threadIds: uniqueThreadIds,
      },
    );
    const skippedForCaller = uniqueThreadIds.length - writableThreads.length;
    const skippedForAssignee = await this.assignWritableThreads({
      authContext,
      threads: writableThreads,
      assigneeWorkspaceMemberId,
    });

    return skippedForCaller + skippedForAssignee;
  }

  async assign({
    authContext,
    threadId,
    assigneeWorkspaceMemberId,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadId: string;
    assigneeWorkspaceMemberId: string | null;
  }): Promise<void> {
    const thread = await this.sharingService.getCallerWritableThreadOrThrow({
      authContext,
      threadId,
    });
    const skippedForAssignee = await this.assignWritableThreads({
      authContext,
      threads: [thread],
      assigneeWorkspaceMemberId,
    });

    assertInboxThreadAssigneeCanReplyOrThrow(skippedForAssignee === 0);
  }

  private async assignWritableThreads({
    authContext,
    threads,
    assigneeWorkspaceMemberId,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threads: InboxThreadWorkspaceEntity[];
    assigneeWorkspaceMemberId: string | null;
  }): Promise<number> {
    const workspaceId = authContext.workspace.id;
    const assignerWorkspaceMemberId = isUserAuthContext(authContext)
      ? authContext.workspaceMemberId
      : undefined;
    const isSelfAssigned =
      assigneeWorkspaceMemberId === assignerWorkspaceMemberId;
    const threadsToChange = isSelfAssigned
      ? threads
      : threads.filter(
          ({ assigneeId }) => assigneeId !== assigneeWorkspaceMemberId,
        );

    if (!isNonEmptyArray(threadsToChange)) {
      return 0;
    }

    const eligibleThreads =
      isDefined(assigneeWorkspaceMemberId) && !isSelfAssigned
        ? await this.sharingService.findThreadsMemberCanReplyTo({
            workspaceId,
            memberId: assigneeWorkspaceMemberId,
            threads: threadsToChange,
          })
        : threadsToChange;

    if (isNonEmptyArray(eligibleThreads)) {
      await this.setAssigneeForThreadsOrThrow({
        workspaceId,
        threads: eligibleThreads,
        assigneeWorkspaceMemberId,
        assignerWorkspaceMemberId,
      });
    }

    return threadsToChange.length - eligibleThreads.length;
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

    assertInboxThreadAssigneeCanReplyOrThrow(
      memberIdsWithAiAccess.has(workspaceMemberId),
    );
  }

  async setAssigneeOrThrow({
    thread,
    ...assignment
  }: {
    workspaceId: string;
    thread: InboxThreadWorkspaceEntity;
    assigneeWorkspaceMemberId: string | null;
    assignerWorkspaceMemberId?: string;
  }): Promise<InboxThreadWorkspaceEntity> {
    const [updatedThread] = await this.setAssigneeForThreadsOrThrow({
      ...assignment,
      threads: [thread],
    });

    return updatedThread;
  }

  private async setAssigneeForThreadsOrThrow({
    workspaceId,
    threads,
    assigneeWorkspaceMemberId,
    assignerWorkspaceMemberId,
  }: {
    workspaceId: string;
    threads: InboxThreadWorkspaceEntity[];
    assigneeWorkspaceMemberId: string | null;
    assignerWorkspaceMemberId?: string;
  }) {
    const threadIds = threads.map(({ id }) => id);
    const updatedThreads =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        async (transactionScope) => {
          const threadRepository =
            transactionScope.getRepositoryWithoutPermissionChecks<InboxThreadWorkspaceEntity>(
              'inboxThread',
              { shouldSkipEventEmission: true },
            );
          const where = { id: In(threadIds) };
          const { affected } = await threadRepository.update(where, {
            assigneeId: assigneeWorkspaceMemberId,
          });

          if (affected !== threadIds.length) {
            return throwInboxThreadNotFound();
          }

          let assignedThreads = await threadRepository.find({ where });

          if (!isDefined(assigneeWorkspaceMemberId)) {
            return assignedThreads;
          }

          const writerUpdates = assignedThreads
            .filter(
              (thread) =>
                thread.workspaceMemberId !== assigneeWorkspaceMemberId &&
                !thread.writerWorkspaceMemberIds?.includes(
                  assigneeWorkspaceMemberId,
                ),
            )
            .map(({ id, writerWorkspaceMemberIds }) => ({
              criteria: id,
              partialEntity: {
                writerWorkspaceMemberIds: [
                  ...(writerWorkspaceMemberIds ?? []),
                  assigneeWorkspaceMemberId,
                ],
              },
            }));

          if (isNonEmptyArray(writerUpdates)) {
            await threadRepository.updateMany(writerUpdates);
            assignedThreads = await threadRepository.find({ where });
          }

          await this.participantWriterService.markAsAssigned({
            transactionScope,
            threads: assignedThreads,
            workspaceMemberId: assigneeWorkspaceMemberId,
            isSelfAssigned:
              assigneeWorkspaceMemberId === assignerWorkspaceMemberId,
          });

          return assignedThreads;
        },
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    const updatedThreadsById = new Map(
      updatedThreads.map((thread) => [thread.id, thread]),
    );

    for (const threadBefore of threads) {
      const threadAfter =
        updatedThreadsById.get(threadBefore.id) ?? throwInboxThreadNotFound();

      await this.threadRecordEventService.emitThreadUpdated({
        workspaceId,
        threadBefore,
        threadAfter,
        workspaceMemberId: assignerWorkspaceMemberId,
      });
    }

    return updatedThreads;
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
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE &&
      isDefined(channelId)
    ) {
      return throwInboxThreadNotFound();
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
    isArchived = false,
  }: {
    workspaceId: string;
    threadId: string;
    channelId: string;
    // filed under done in the channel, until activity brings it back
    isArchived?: boolean;
  }): Promise<void> {
    const thread =
      (await this.threadRepository.findOne(workspaceId, {
        where: { id: threadId },
      })) ?? throwInboxThreadNotFound();

    if (isDefined(thread.channelId)) {
      return;
    }

    await this.writeThreadChannel({
      workspaceId,
      thread,
      channelId,
      isArchived,
    });
  }

  private async writeThreadChannel({
    workspaceId,
    thread,
    channelId,
    isArchived = false,
  }: {
    workspaceId: string;
    thread: InboxThreadWorkspaceEntity;
    channelId: string | null;
    isArchived?: boolean;
  }): Promise<void> {
    const threadId = thread.id;
    // Owner re-checked in the UPDATE: removing a member clears it on their channel chats
    const movedThreadIds =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        async (transactionScope) => {
          if (isDefined(channelId)) {
            await lockInboxChannelForThreadWriteOrThrow({
              transactionScope,
              channelRepository: this.channelRepository,
              workspaceId: workspaceId,
              channelId,
            });
          }

          const threadRepository =
            transactionScope.getRepositoryWithoutPermissionChecks<InboxThreadWorkspaceEntity>(
              'inboxThread',
              { shouldSkipEventEmission: true },
            );
          const currentThread = await threadRepository.findOne({
            select: ['channelId', 'workspaceMemberId'],
            where: { id: threadId },
          });

          if (!isDefined(currentThread)) {
            return throwInboxThreadNotFound();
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
              channelArchivedAt: isArchived ? new Date().toISOString() : null,
              channelSnoozedUntil: null,
            },
          );

          if (!isNonEmptyArray(movedThreads)) {
            return throwInboxChannelBusy();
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
  }: InboxThreadAccessArgs & {
    thread: InboxThreadWorkspaceEntity;
    channelId: string | null;
    callerAuthContext: AgentInboxCallerAuthContext;
  }): Promise<InboxThreadWorkspaceEntity> {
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
    threadBefore?: InboxThreadWorkspaceEntity;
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
    thread: InboxThreadWorkspaceEntity;
    activity: InboxThreadActivity;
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
