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
import { InboxStreamRecoveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { InboxWaitingRunService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-waiting-run.service';
import { AgentTurnStreamService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-turn-stream.service';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { InboxMessageStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-status.enum';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

@Injectable()
export class AgentRunConversationService {
  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    private readonly conversationWriterService: AgentConversationWriterService,
    private readonly streamRecoveryService: InboxStreamRecoveryService,
    private readonly turnStreamService: AgentTurnStreamService,
    private readonly waitingRunService: InboxWaitingRunService,
    private readonly agentRunJobScopeService: AgentRunJobScopeService,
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
      await this.conversationWriterService.runInTransaction({
        workspaceId,
        threadId,
        work: (scope) =>
          scope.upsert({
            name: 'inboxThread',
            values: { id: threadId, title },
            conflictPaths: ['id'],
          }),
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
    runId,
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
    // set on a turn that continues a run after a pause
    runId?: string;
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
          runId,
          id: requestedTurnId,
          status: AgentTurnStatus.RUNNING,
          createdBy,
          scope,
        });

        const takenMessageCount = await scope.update({
          name: 'inboxMessage',
          where: {
            threadId,
            status: InboxMessageStatus.QUEUED,
            ...(isDefined(queuedMessageIds)
              ? { id: In(queuedMessageIds) }
              : {}),
          },
          values: {
            status: InboxMessageStatus.SENT,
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
                ? InboxMessageRole.ASSISTANT
                : InboxMessageRole.USER,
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
