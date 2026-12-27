import { Injectable } from '@nestjs/common';

import groupBy from 'lodash.groupby';
import { isDefined } from 'twenty-shared/utils';
import { In, IsNull, MoreThanOrEqual } from 'typeorm';

import { AGENT_RUNS_MAX_LIMIT } from 'src/engine/metadata-modules/ai/ai-agent-runs/constants/agent-runs-max-limit.constant';
import { type AgentRunDTO } from 'src/engine/metadata-modules/ai/ai-agent-runs/dtos/agent-run.dto';
import { mapAgentTurnsToAgentRun } from 'src/engine/metadata-modules/ai/ai-agent-runs/utils/map-agent-turns-to-agent-run.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { type InboxMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message-part.workspace-entity';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import { type AgentTurnWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-turn.workspace-entity';

@Injectable()
export class AgentRunsService {
  constructor(
    @InjectAgentHistoryRepository('agentTurn')
    private readonly turnRepository: AgentHistoryRepository<AgentTurnWorkspaceEntity>,
    @InjectAgentHistoryRepository('inboxMessage')
    private readonly messageRepository: AgentHistoryRepository<InboxMessageWorkspaceEntity>,
    @InjectAgentHistoryRepository('inboxMessagePart')
    private readonly messagePartRepository: AgentHistoryRepository<InboxMessagePartWorkspaceEntity>,
    private readonly inboxSharingService: InboxSharingService,
  ) {}

  // tool inputs and outputs can be large, so parts are read without them
  async findAgentRuns({
    workspaceId,
    workspaceMemberId,
    agentId,
    limit,
  }: {
    workspaceId: string;
    workspaceMemberId: string | undefined;
    agentId: string;
    limit: number;
  }): Promise<AgentRunDTO[]> {
    // a run is listed by its first turn, the only one without a run to continue
    const firstTurns = await this.turnRepository.find(workspaceId, {
      where: { agentId, runId: IsNull() },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: Math.min(Math.max(limit, 1), AGENT_RUNS_MAX_LIMIT),
      relations: { thread: true },
    });
    const oldestFirstTurn = firstTurns[firstTurns.length - 1];
    // bounded by date so the agent's index is read from the oldest listed run on
    const continuationTurns = isDefined(oldestFirstTurn)
      ? await this.turnRepository.find(workspaceId, {
          where: {
            agentId,
            runId: In(firstTurns.map((turn) => turn.id)),
            createdAt: MoreThanOrEqual(oldestFirstTurn.createdAt),
          },
          order: { createdAt: 'ASC', id: 'ASC' },
        })
      : [];
    const turns = [...firstTurns, ...continuationTurns];

    const messages =
      turns.length > 0
        ? await this.messageRepository.find(workspaceId, {
            where: { turnId: In(turns.map((turn) => turn.id)) },
            select: ['id', 'turnId', 'role', 'agentId', 'createdAt'],
            order: { createdAt: 'ASC' },
          })
        : [];

    const parts =
      messages.length > 0
        ? await this.messagePartRepository.find(workspaceId, {
            where: { messageId: In(messages.map((message) => message.id)) },
            select: [
              'id',
              'messageId',
              'orderIndex',
              'type',
              'textContent',
              'toolName',
            ],
          })
        : [];

    const partsByMessageId = groupBy(parts, (part) => part.messageId);
    const messagesByTurnId = groupBy(messages, (message) => message.turnId);
    const continuationTurnsByRunId = groupBy(
      continuationTurns,
      (turn) => turn.runId,
    );
    const withMessages = (turn: AgentTurnWorkspaceEntity) => ({
      ...turn,
      messages: (messagesByTurnId[turn.id] ?? []).map((message) => ({
        ...message,
        parts: partsByMessageId[message.id] ?? [],
      })),
    });
    const readableThreadIds = await this.findReadableThreadIds({
      workspaceId,
      workspaceMemberId,
      threadIds: firstTurns
        .filter(
          (turn) => isDefined(turn.thread) && !isDefined(turn.thread.deletedAt),
        )
        .map((turn) => turn.threadId)
        .filter(isDefined),
    });

    return firstTurns.map((firstTurn) => ({
      ...mapAgentTurnsToAgentRun([
        withMessages(firstTurn),
        ...(continuationTurnsByRunId[firstTurn.id] ?? []).map(withMessages),
      ]),
      canReadThread:
        isDefined(firstTurn.threadId) &&
        readableThreadIds.has(firstTurn.threadId),
    }));
  }

  // Conversations are private, while runs are listed to anyone managing the agent
  private async findReadableThreadIds({
    workspaceId,
    workspaceMemberId,
    threadIds,
  }: {
    workspaceId: string;
    workspaceMemberId: string | undefined;
    threadIds: string[];
  }): Promise<Set<string>> {
    if (!isDefined(workspaceMemberId) || threadIds.length === 0) {
      return new Set();
    }

    try {
      return new Set(
        await this.inboxSharingService.findReadableThreadIds({
          workspaceId,
          workspaceMemberId,
          threadIds: [...new Set(threadIds)],
        }),
      );
    } catch (error) {
      // thrown when the member cannot use AI chat, which only means no conversation opens
      if (
        error instanceof AiException &&
        error.code === AiExceptionCode.THREAD_NOT_FOUND
      ) {
        return new Set();
      }
      throw error;
    }
  }
}
