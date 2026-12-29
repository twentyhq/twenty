import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { type AiRunUsage } from 'twenty-shared/application';
import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';
import { markTurnCreatorAsBuiltInAssistant } from 'src/engine/metadata-modules/ai/ai-history/utils/mark-turn-creator-as-built-in-assistant.util';
import { type StreamErrorPayload } from 'src/engine/metadata-modules/ai/ai-history/utils/map-error-to-stream-error.util';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentHistoryTransactionService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-transaction.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import { type AgentTurnWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-turn.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { type AgentTurnUsage } from 'src/engine/metadata-modules/ai/ai-billing/types/agent-turn-usage.type';
import { isAgentTurnStatusFinal } from 'src/engine/metadata-modules/ai/ai-history/utils/is-agent-turn-status-final.util';

export type AgentTurnStreamClaim = {
  threadId: string;
  streamId: string;
};

@Injectable()
export class AgentTurnRecorderService {
  private readonly logger = new Logger(AgentTurnRecorderService.name);

  constructor(
    @InjectAgentHistoryRepository('agentTurn')
    private readonly turnRepository: AgentHistoryRepository<AgentTurnWorkspaceEntity>,
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    @InjectAgentHistoryRepository('inboxMessage')
    private readonly messageRepository: AgentHistoryRepository<InboxMessageWorkspaceEntity>,
    private readonly transactionService: AgentHistoryTransactionService,
  ) {}

  // A resumed or retried turn runs again, so it keeps its first start. Its
  // creator is whoever first ran it: chat turns are inserted before their
  // sender is known, so they carry the default creator until then
  async markRunning({
    workspaceId,
    turnId,
    modelId,
    createdBy,
    isBuiltInAssistant = false,
    streamClaim,
  }: {
    workspaceId: string;
    turnId: string;
    modelId?: string;
    createdBy?: ActorMetadata;
    isBuiltInAssistant?: boolean;
    streamClaim?: AgentTurnStreamClaim;
  }): Promise<boolean> {
    const turn = await this.turnRepository.findOne(workspaceId, {
      where: { id: turnId },
      select: [
        'id',
        'startedAt',
        'createdBySource',
        'createdByWorkspaceMemberId',
        'createdByName',
        'createdByContext',
      ],
    });

    if (
      !isDefined(turn) ||
      !(await this.isStreamClaimHeld({ workspaceId, streamClaim }))
    ) {
      return false;
    }

    const creator =
      isDefined(createdBy) && turn.createdBy.source === FieldActorSource.SYSTEM
        ? createdBy
        : turn.createdBy;

    const { affected } = await this.turnRepository.update(
      workspaceId,
      { id: turnId },
      {
        status: AgentTurnStatus.RUNNING,
        startedAt: turn.startedAt ?? new Date().toISOString(),
        endedAt: null,
        error: null,
        ...(isDefined(modelId) ? { modelId } : {}),
        createdBy: isBuiltInAssistant
          ? markTurnCreatorAsBuiltInAssistant(creator)
          : creator,
      },
    );

    return affected > 0;
  }

  // A stream that lost its claim leaves the turn to whoever took the claim
  async finish({
    workspaceId,
    turnId,
    status,
    error = null,
    modelId,
    streamClaim,
  }: {
    workspaceId: string;
    turnId: string;
    status: AgentTurnStatus;
    error?: StreamErrorPayload | null;
    modelId?: string;
    streamClaim?: AgentTurnStreamClaim;
  }): Promise<boolean> {
    if (!(await this.isStreamClaimHeld({ workspaceId, streamClaim }))) {
      return false;
    }

    const { affected } = await this.turnRepository.update(
      workspaceId,
      { id: turnId },
      {
        status,
        error,
        endedAt: isAgentTurnStatusFinal(status)
          ? new Date().toISOString()
          : null,
        ...(isDefined(modelId) ? { modelId } : {}),
      },
    );

    return affected > 0;
  }

  // Credits were spent whatever became of the turn, so usage is never guarded by a stream claim, and a
  // failure to count it must not fail a reply already saved
  async recordUsage({
    workspaceId,
    turnId,
    threadId,
    usage,
  }: {
    workspaceId: string;
    turnId: string;
    // null for a turn without a conversation, which has no thread totals to add to
    threadId: string | null;
    usage: AgentTurnUsage;
  }): Promise<void> {
    try {
      const [turn, thread] = await Promise.all([
        this.turnRepository.findOne(workspaceId, {
          where: { id: turnId },
          select: [
            'id',
            'inputTokens',
            'outputTokens',
            'cacheReadTokens',
            'cacheCreationTokens',
            'inputCredits',
            'outputCredits',
          ],
        }),
        isDefined(threadId)
          ? this.threadRepository.findOne(workspaceId, {
              where: { id: threadId },
              select: [
                'id',
                'totalInputTokens',
                'totalOutputTokens',
                'totalCacheReadTokens',
                'totalCacheCreationTokens',
                'totalInputCredits',
                'totalOutputCredits',
              ],
            })
          : null,
      ]);

      await this.transactionService.run({
        workspaceId,
        threadId,
        work: async (scope) => {
          if (isDefined(thread)) {
            await scope.update({
              name: 'inboxThread',
              where: { id: thread.id },
              values: {
                totalInputTokens:
                  Number(thread.totalInputTokens) + usage.inputTokens,
                totalOutputTokens:
                  Number(thread.totalOutputTokens) + usage.outputTokens,
                totalCacheReadTokens:
                  Number(thread.totalCacheReadTokens) + usage.cacheReadTokens,
                totalCacheCreationTokens:
                  Number(thread.totalCacheCreationTokens) +
                  usage.cacheCreationTokens,
                totalInputCredits:
                  Number(thread.totalInputCredits) + usage.inputCredits,
                totalOutputCredits:
                  Number(thread.totalOutputCredits) + usage.outputCredits,
              },
            });
          }

          if (isDefined(turn)) {
            await scope.update({
              name: 'agentTurn',
              where: { id: turn.id },
              values: {
                inputTokens: Number(turn.inputTokens ?? 0) + usage.inputTokens,
                outputTokens:
                  Number(turn.outputTokens ?? 0) + usage.outputTokens,
                cacheReadTokens:
                  Number(turn.cacheReadTokens ?? 0) + usage.cacheReadTokens,
                cacheCreationTokens:
                  Number(turn.cacheCreationTokens ?? 0) +
                  usage.cacheCreationTokens,
                inputCredits:
                  Number(turn.inputCredits ?? 0) + usage.inputCredits,
                outputCredits:
                  Number(turn.outputCredits ?? 0) + usage.outputCredits,
              },
            });
          }
        },
      });
    } catch (error) {
      this.logger.warn(
        `Could not record the usage of turn ${turnId}: ${formatErrorWithCause(error)}`,
      );
    }
  }

  // the waiting turn is the one holding the question, whoever ends the wait
  async endWaitingTurn({
    workspaceId,
    messageId,
    status,
  }: {
    workspaceId: string;
    messageId: string;
    status: AgentTurnStatus.COMPLETED | AgentTurnStatus.CANCELLED;
  }): Promise<void> {
    const message = await this.messageRepository.findOne(workspaceId, {
      where: { id: messageId },
      select: ['id', 'turnId'],
    });

    if (!isDefined(message?.turnId)) {
      return;
    }

    await this.turnRepository.update(
      workspaceId,
      { id: message.turnId, status: AgentTurnStatus.WAITING_FOR_INPUT },
      { status, endedAt: new Date().toISOString() },
    );
  }

  // a thread runs one turn at a time, so the running turn is the one the released stream was running
  async releaseStreamClaim({
    workspaceId,
    threadId,
    streamId,
    endRunningTurn,
  }: AgentTurnStreamClaim & {
    workspaceId: string;
    endRunningTurn?: {
      status: AgentTurnStatus.CANCELLED | AgentTurnStatus.FAILED;
      error?: StreamErrorPayload | null;
    };
  }): Promise<boolean> {
    return this.transactionService.run({
      workspaceId,
      threadId,
      work: async (scope) => {
        const releasedThreadCount = await scope.update({
          name: 'inboxThread',
          where: { id: threadId, activeStreamId: streamId },
          values: { activeStreamId: null },
        });

        if (releasedThreadCount === 0) {
          return false;
        }

        if (isDefined(endRunningTurn)) {
          await scope.update({
            name: 'agentTurn',
            where: { threadId, status: AgentTurnStatus.RUNNING },
            values: {
              status: endRunningTurn.status,
              error: endRunningTurn.error ?? null,
              endedAt: new Date().toISOString(),
            },
          });
        }

        return true;
      },
    });
  }

  async findUsageOrThrow({
    workspaceId,
    turnId,
  }: {
    workspaceId: string;
    turnId: string;
  }): Promise<AiRunUsage> {
    const turn = await this.turnRepository.findOne(workspaceId, {
      where: { id: turnId },
      select: ['inputTokens', 'outputTokens'],
    });

    if (!isDefined(turn)) {
      throw new AiException(
        `Turn ${turnId} not found`,
        AiExceptionCode.AGENT_EXECUTION_FAILED,
      );
    }

    return {
      inputTokens: turn.inputTokens ?? 0,
      outputTokens: turn.outputTokens ?? 0,
    };
  }

  async findTurn({
    workspaceId,
    turnId,
  }: {
    workspaceId: string;
    turnId: string;
  }): Promise<Pick<AgentTurnWorkspaceEntity, 'id' | 'status'> | null> {
    return this.turnRepository.findOne(workspaceId, {
      where: { id: turnId },
      select: ['id', 'status'],
    });
  }

  async findLatestTurn({
    workspaceId,
    threadId,
  }: {
    workspaceId: string;
    threadId: string;
  }): Promise<Pick<
    AgentTurnWorkspaceEntity,
    'id' | 'status' | 'error'
  > | null> {
    return this.turnRepository.findOne(workspaceId, {
      where: { threadId },
      order: { createdAt: 'DESC', id: 'DESC' },
      select: ['id', 'status', 'error'],
    });
  }

  async findLatestTurnError({
    workspaceId,
    threadId,
  }: {
    workspaceId: string;
    threadId: string;
  }): Promise<StreamErrorPayload | null> {
    const latestTurn = await this.findLatestTurn({ workspaceId, threadId });

    return latestTurn?.status === AgentTurnStatus.FAILED
      ? (latestTurn.error ?? null)
      : null;
  }

  private async isStreamClaimHeld({
    workspaceId,
    streamClaim,
  }: {
    workspaceId: string;
    streamClaim?: AgentTurnStreamClaim;
  }): Promise<boolean> {
    if (!isDefined(streamClaim)) {
      return true;
    }

    const thread = await this.threadRepository.findOne(workspaceId, {
      where: { id: streamClaim.threadId },
      select: ['id', 'activeStreamId'],
    });

    return (
      isNonEmptyString(thread?.activeStreamId) &&
      thread.activeStreamId === streamClaim.streamId
    );
  }
}
