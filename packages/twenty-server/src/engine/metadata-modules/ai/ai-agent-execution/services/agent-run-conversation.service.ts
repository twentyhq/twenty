import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { generateId } from 'ai';
import {
  type ExtendedFileUIPart,
  type ExtendedUIMessagePart,
} from 'twenty-shared/ai';
import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { AGENT_RUN_CONVERSATION_BUSY } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-conversation-busy.constant';
import { AgentRunJobScopeService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-job-scope.service';
import { type AgentRunSpec } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-spec.type';
import { type AgentRunStream } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-stream.type';
import { type ContinueAgentRunJobData } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/continue-agent-run-job-data.type';
import { type RunAgentJobData } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/run-agent-job-data.type';
import { type RunAgentMessageWithProviderMetadata } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/run-agent-message-with-provider-metadata.type';
import { AgentChatStreamRecoveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-stream-recovery.service';
import { AgentChatWaitingRunService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-waiting-run.service';
import { AgentTurnStreamService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-turn-stream.service';
import { findAgentChatFlatObjectMetadata } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-agent-chat-flat-object-metadata.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { AgentMessageStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-status.enum';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { PrivateRecordSystemWriteService } from 'src/engine/permissions/private-record/services/private-record-system-write.service';
import { isCreatedPrivateByDefault } from 'src/engine/permissions/private-record/utils/is-created-private-by-default.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentRunConversationService {
  constructor(
    @InjectAgentHistoryRepository('agentChatThread')
    private readonly threadRepository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>,
    private readonly conversationWriterService: AgentConversationWriterService,
    private readonly streamRecoveryService: AgentChatStreamRecoveryService,
    private readonly turnStreamService: AgentTurnStreamService,
    private readonly waitingRunService: AgentChatWaitingRunService,
    private readonly agentRunJobScopeService: AgentRunJobScopeService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly privateRecordSystemWriteService: PrivateRecordSystemWriteService,
  ) {}

  async runClaimed<TResult>({
    workspaceId,
    threadId,
    title,
    work,
  }: {
    workspaceId: string;
    threadId: string;
    title: string;
    work: (stream: AgentRunStream) => Promise<TResult>;
  }): Promise<TResult | typeof AGENT_RUN_CONVERSATION_BUSY> {
    const streamId = generateId();
    const isClaimed = await this.claimThread({
      workspaceId,
      threadId,
      title,
      streamId,
    });

    if (!isClaimed) {
      return AGENT_RUN_CONVERSATION_BUSY;
    }

    const claim = { workspaceId, threadId, streamId };

    return this.turnStreamService.runClaimed({
      claim,
      work: (abortSignal) => work({ claim, abortSignal }),
    });
  }

  async waitForThread({
    workspaceId,
    threadId,
    jobName,
    jobData,
    spec,
  }: {
    workspaceId: string;
    threadId: string;
    jobName: string;
    jobData: RunAgentJobData | ContinueAgentRunJobData;
    spec: AgentRunSpec;
  }): Promise<void> {
    await this.waitingRunService.wait({
      workspaceId,
      threadId,
      run: {
        jobName,
        jobData,
        scope: await this.agentRunJobScopeService.resolve({
          workspaceId,
          spec,
        }),
      },
    });
  }

  // A run holds its conversation's stream while it goes on, as a chat reply does, so nothing else
  // writes to the conversation meanwhile. A stream whose worker died is reaped first
  private async claimThread({
    workspaceId,
    threadId,
    title,
    streamId,
  }: {
    workspaceId: string;
    threadId: string;
    title: string;
    streamId: string;
  }): Promise<boolean> {
    const thread = await this.threadRepository.findOne(workspaceId, {
      where: { id: threadId },
      select: ['id', 'activeStreamId'],
    });

    if (isDefined(thread)) {
      const interruptedError = await this.streamRecoveryService.reapDeadStream({
        thread,
        workspaceId,
      });

      // a live stream keeps the conversation, so a claim could only fail
      if (
        isNonEmptyString(thread.activeStreamId) &&
        !isDefined(interruptedError)
      ) {
        return false;
      }
    } else {
      const { featureFlagsMap, flatObjectMetadataMaps } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'featureFlagsMap',
          'flatObjectMetadataMaps',
        ]);
      const threadObjectMetadata =
        findAgentChatFlatObjectMetadata(
          flatObjectMetadataMaps,
          'agentChatThread',
        ) ?? throwAgentChatThreadNotFound();

      await this.conversationWriterService.runInTransaction({
        workspaceId,
        threadId,
        work: async (scope) => {
          await scope.upsert({
            name: 'agentChatThread',
            values: { id: threadId, title },
            conflictPaths: ['id'],
          });

          if (
            isCreatedPrivateByDefault({
              flatObjectMetadata: threadObjectMetadata,
              featureFlagsMap,
            })
          ) {
            await this.privateRecordSystemWriteService.setRecordsPrivacy({
              workspaceId,
              objectMetadataId: threadObjectMetadata.id,
              recordIds: [threadId],
              isPrivate: true,
              transactionScope: {
                workspaceId,
                executeRawQuery: scope.executeRawQuery,
                afterCommit: scope.afterCommit,
              },
            });
          }
        },
      });
    }

    return this.streamRecoveryService.tryClaimStream({
      workspaceId,
      threadId,
      streamId,
    });
  }

  // The turn is written before the agent runs, so a run in progress or one that fails is on record.
  // Messages members sent while the conversation was busy, or while the run waited, are its input too
  async openTurn({
    workspaceId,
    threadId,
    agentId,
    turnId: requestedTurnId,
    senderWorkspaceMemberId,
    senderApplicationId,
    createdBy,
    messages,
    queuedMessageIds,
    requiresQueuedMessages = isDefined(queuedMessageIds),
  }: {
    workspaceId: string;
    threadId: string;
    agentId: string | null;
    turnId?: string;
    senderWorkspaceMemberId: string | null;
    senderApplicationId: string | null;
    createdBy: ActorMetadata;
    messages: RunAgentMessageWithProviderMetadata[];
    queuedMessageIds?: string[];
    requiresQueuedMessages?: boolean;
  }): Promise<{
    turnId: string;
    promptMessageIds: string[];
    hasTakenQueuedMessages: boolean;
  } | null> {
    if (requiresQueuedMessages && !isNonEmptyArray(queuedMessageIds)) {
      return null;
    }

    return this.conversationWriterService.runInTransaction({
      workspaceId,
      threadId,
      work: async (scope) => {
        const turnId = await this.conversationWriterService.insertTurn({
          workspaceId,
          threadId,
          agentId,
          id: requestedTurnId,
          status: AgentTurnStatus.RUNNING,
          createdBy,
          scope,
        });

        const takenMessageCount = await scope.update({
          name: 'agentMessage',
          where: {
            threadId,
            status: AgentMessageStatus.QUEUED,
            ...(isDefined(queuedMessageIds)
              ? { id: In(queuedMessageIds) }
              : {}),
          },
          values: {
            status: AgentMessageStatus.SENT,
            turnId,
            processedAt: new Date().toISOString(),
          },
        });

        if (requiresQueuedMessages && takenMessageCount === 0) {
          await scope.delete({ name: 'agentTurn', where: { id: turnId } });

          return null;
        }

        const promptMessageIds: string[] = [];

        for (const message of messages) {
          const isAssistantMessage = message.role === 'assistant';

          promptMessageIds.push(
            await this.conversationWriterService.insertMessage({
              workspaceId,
              threadId,
              turnId,
              role: isAssistantMessage
                ? AgentMessageRole.ASSISTANT
                : AgentMessageRole.USER,
              agentId: null,
              senderWorkspaceMemberId: isAssistantMessage
                ? null
                : senderWorkspaceMemberId,
              senderApplicationId: isAssistantMessage
                ? null
                : senderApplicationId,
              parts: this.buildMessageParts(message),
              scope,
            }),
          );
        }

        return {
          turnId,
          promptMessageIds,
          hasTakenQueuedMessages: takenMessageCount > 0,
        };
      },
    });
  }

  private buildMessageParts(
    message: RunAgentMessageWithProviderMetadata,
  ): ExtendedUIMessagePart[] {
    const fileParts = (message.attachments ?? []).map(
      (attachment): ExtendedFileUIPart => ({
        type: 'file',
        mediaType: '',
        filename: attachment.filename,
        url: '',
        fileId: attachment.fileId,
      }),
    );

    return [
      ...(isNonEmptyString(message.content)
        ? [
            {
              type: 'text' as const,
              text: message.content,
              providerMetadata: message.providerMetadata,
            },
          ]
        : []),
      ...fileParts,
    ];
  }
}
