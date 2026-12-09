import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray, isPlainObject } from 'twenty-shared/utils';

import { PAUSING_TOOLS } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/pausing-tools.constant';
import { findAwaitingPausingTool } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/find-awaiting-pausing-tool.util';
import { AgentChatThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-participant.service';
import { AgentChatThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-record-event.service';
import { type AgentChatThreadWriteStep } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-write-step.type';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { AgentMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-message-part.workspace-entity';
import { type AgentMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-message.workspace-entity';
import { type AgentTurnWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-turn.workspace-entity';
import { buildToolCallStatusCondition } from 'src/engine/metadata-modules/ai/ai-history/utils/build-tool-call-status-condition.util';
import { readToolCallStatus } from 'src/engine/metadata-modules/ai/ai-history/utils/read-tool-call-status.util';
import { buildToolCallNotPendingException } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/build-tool-call-not-pending-exception.util';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

@Injectable()
export class ToolCallAnswerRecorderService {
  constructor(
    @InjectAgentHistoryRepository('agentMessagePart')
    private readonly messagePartRepository: AgentHistoryRepository<AgentMessagePartWorkspaceEntity>,
    private readonly threadRecordEventService: AgentChatThreadRecordEventService,
    private readonly participantService: AgentChatThreadParticipantService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
  ) {}

  async findAwaitingToolParts({
    messageId,
    workspaceId,
  }: {
    messageId: string;
    workspaceId: string;
  }): Promise<
    Pick<AgentMessagePartWorkspaceEntity, 'id' | 'toolName' | 'toolOutput'>[]
  > {
    const parts = await this.messagePartRepository.find(workspaceId, {
      where: { messageId },
      select: ['id', 'toolName', 'toolOutput'],
    });

    return parts.filter((part) => isDefined(findAwaitingPausingTool(part)));
  }

  async findQueuedToolParts({
    messageId,
    workspaceId,
  }: {
    messageId: string;
    workspaceId: string;
  }): Promise<
    Pick<
      AgentMessagePartWorkspaceEntity,
      'id' | 'toolCallId' | 'toolName' | 'toolInput' | 'toolOutput'
    >[]
  > {
    const parts = await this.messagePartRepository.find(workspaceId, {
      where: { messageId },
      select: ['id', 'toolCallId', 'toolName', 'toolInput', 'toolOutput'],
      order: { orderIndex: 'ASC' },
    });

    return parts.filter(
      (part) =>
        isDefined(part.toolName) &&
        PAUSING_TOOLS.has(part.toolName) &&
        readToolCallStatus(part.toolOutput) === 'queued',
    );
  }

  async claimQueuedToolCall({
    partId,
    toolOutput,
    workspaceId,
  }: {
    partId: string;
    toolOutput: Record<string, unknown>;
    workspaceId: string;
  }): Promise<boolean> {
    return this.runInTransaction(workspaceId, (scope) =>
      this.claimToolPartWith({ scope, partId, toolOutput, status: 'queued' }),
    );
  }

  // only a still-pending call is claimed, so two answers never both run it
  async claimToolCallAnswerOrThrow({
    threadId,
    partId,
    toolOutput,
    workspaceId,
    workspaceMemberId,
  }: {
    threadId: string;
    partId: string;
    toolOutput: Record<string, unknown>;
    workspaceId: string;
    workspaceMemberId: string;
  }): Promise<void> {
    await this.participantService.resolveMention({
      threadId,
      workspaceId,
      workspaceMemberId,
      writeResponse: async ({ scope }) => {
        const isClaimed = await this.claimToolPartWith({
          scope,
          partId,
          toolOutput,
          status: 'pending',
        });

        if (!isClaimed) {
          throw buildToolCallNotPendingException();
        }
      },
    });
  }

  // written together so an answer never strands a conversation waiting on answered calls
  async recordToolCallAnswer({
    threadId,
    messageId,
    partId,
    toolOutput,
    isLastAnswer,
    workspaceId,
    resolveMentionForWorkspaceMemberId,
  }: {
    threadId: string;
    messageId: string;
    partId: string;
    toolOutput: Record<string, unknown>;
    isLastAnswer: boolean;
    workspaceId: string;
    resolveMentionForWorkspaceMemberId: string | null;
  }): Promise<void> {
    let isPendingQuestionCleared = false;

    const writeResponse: AgentChatThreadWriteStep = async ({ scope }) => {
      await this.getMessagePartRepository(scope).update(
        { id: partId },
        { toolOutput },
      );

      if (!isLastAnswer) {
        return;
      }

      isPendingQuestionCleared = await this.clearPendingQuestionWith({
        scope,
        threadId,
        messageId,
      });
    };

    if (isDefined(resolveMentionForWorkspaceMemberId)) {
      await this.participantService.resolveMention({
        workspaceId,
        workspaceMemberId: resolveMentionForWorkspaceMemberId,
        threadId,
        writeResponse,
      });
    } else {
      await this.runInTransaction(workspaceId, (scope) =>
        writeResponse({ scope, threadId }),
      );
    }

    if (isPendingQuestionCleared) {
      await this.threadRecordEventService.emitPendingQuestionCleared({
        workspaceId,
        threadId,
        messageId,
      });
    }
  }

  async clearPendingQuestion({
    threadId,
    messageId,
    workspaceId,
  }: {
    threadId: string;
    messageId: string;
    workspaceId: string;
  }): Promise<void> {
    const isPendingQuestionCleared = await this.runInTransaction(
      workspaceId,
      (scope) => this.clearPendingQuestionWith({ scope, threadId, messageId }),
    );

    if (isPendingQuestionCleared) {
      await this.threadRecordEventService.emitPendingQuestionCleared({
        workspaceId,
        threadId,
        messageId,
      });
    }
  }

  private runInTransaction<TResult>(
    workspaceId: string,
    work: (scope: WorkspaceTransactionScope) => Promise<TResult>,
  ): Promise<TResult> {
    return this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      work,
      buildSystemAuthContext(workspaceId),
      { lite: true },
    );
  }

  private getMessagePartRepository(scope: WorkspaceTransactionScope) {
    return scope.getRepositoryWithoutPermissionChecks<AgentMessagePartWorkspaceEntity>(
      'inboxMessagePart',
      { shouldSkipEventEmission: true },
    );
  }

  private async claimToolPartWith({
    scope,
    partId,
    toolOutput,
    status,
  }: {
    scope: WorkspaceTransactionScope;
    partId: string;
    toolOutput: Record<string, unknown>;
    status: 'pending' | 'queued';
  }): Promise<boolean> {
    const messagePartRepository = this.getMessagePartRepository(scope);
    const part = await messagePartRepository.findOne({
      where: { id: partId },
      select: ['id', 'toolOutput'],
      withDeleted: true,
    });

    if (
      !isDefined(part) ||
      !isPlainObject(part.toolOutput) ||
      readToolCallStatus(part.toolOutput) !== status
    ) {
      return false;
    }

    const { generatedMaps: claimedParts } = await messagePartRepository.update(
      { id: partId, toolOutput: buildToolCallStatusCondition(status) },
      { toolOutput: { ...part.toolOutput, ...toolOutput } },
    );

    return isNonEmptyArray(claimedParts);
  }

  private async clearPendingQuestionWith({
    scope,
    threadId,
    messageId,
  }: {
    scope: WorkspaceTransactionScope;
    threadId: string;
    messageId: string;
  }): Promise<boolean> {
    const { generatedMaps: clearedThreads } = await scope
      .getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
        'inboxThread',
        { shouldSkipEventEmission: true },
      )
      .update(
        { id: threadId, pendingQuestionMessageId: messageId },
        { pendingQuestionMessageId: null },
      );

    if (!isNonEmptyArray(clearedThreads)) {
      return false;
    }

    const message = await scope
      .getRepositoryWithoutPermissionChecks<AgentMessageWorkspaceEntity>(
        'inboxMessage',
        { shouldSkipEventEmission: true },
      )
      .findOne({
        where: { id: messageId },
        select: ['id', 'turnId'],
        withDeleted: true,
      });

    if (isDefined(message?.turnId)) {
      await scope
        .getRepositoryWithoutPermissionChecks<AgentTurnWorkspaceEntity>(
          'agentTurn',
          { shouldSkipEventEmission: true },
        )
        .update(
          { id: message.turnId, status: AgentTurnStatus.WAITING_FOR_INPUT },
          {
            status: AgentTurnStatus.COMPLETED,
            endedAt: new Date().toISOString(),
          },
        );
    }

    return true;
  }
}
