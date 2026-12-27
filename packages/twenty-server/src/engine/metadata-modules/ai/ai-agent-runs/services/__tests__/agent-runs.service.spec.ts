import { FieldActorSource } from 'twenty-shared/types';
import { In, IsNull } from 'typeorm';

import { AgentRunsService } from 'src/engine/metadata-modules/ai/ai-agent-runs/services/agent-runs.service';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

const buildTurn = ({
  id,
  runId = null,
  status = AgentTurnStatus.COMPLETED,
  deletedAt = null,
}: {
  id: string;
  runId?: string | null;
  status?: AgentTurnStatus;
  deletedAt?: string | null;
}) => ({
  id,
  runId,
  threadId: `thread-of-${runId ?? id}`,
  status,
  error: null,
  createdAt: '2026-10-05T10:00:00.000Z',
  startedAt: null,
  endedAt: null,
  modelId: null,
  inputTokens: null,
  outputTokens: null,
  inputCredits: null,
  outputCredits: null,
  createdBy: {
    source: FieldActorSource.APPLICATION,
    name: 'App',
    workspaceMemberId: null,
    context: {},
  },
  thread: { title: null, deletedAt },
});

const buildService = ({
  turns,
  continuationTurns = [],
  messages,
  parts,
  readableThreadIds = [],
}: {
  turns: unknown[];
  continuationTurns?: unknown[];
  messages: unknown[];
  parts: unknown[];
  readableThreadIds?: string[];
}) => {
  const turnRepository = {
    find: jest
      .fn()
      .mockResolvedValueOnce(turns)
      .mockResolvedValueOnce(continuationTurns),
  };
  const messageRepository = { find: jest.fn().mockResolvedValue(messages) };
  const messagePartRepository = { find: jest.fn().mockResolvedValue(parts) };
  const inboxSharingService = {
    findReadableThreadIds: jest.fn(
      async ({ threadIds }: { threadIds: string[] }) =>
        readableThreadIds.filter((threadId) => threadIds.includes(threadId)),
    ),
  };

  return {
    service: new AgentRunsService(
      turnRepository as never,
      messageRepository as never,
      messagePartRepository as never,
      inboxSharingService as never,
    ),
    turnRepository,
    messageRepository,
    messagePartRepository,
    inboxSharingService,
  };
};

describe('AgentRunsService', () => {
  it('gives each run the messages and parts of its own turn', async () => {
    const { service, messageRepository, messagePartRepository } = buildService({
      turns: [buildTurn({ id: 'turn-a' }), buildTurn({ id: 'turn-b' })],
      messages: [
        {
          id: 'message-a',
          turnId: 'turn-a',
          role: 'user',
          createdAt: '2026-10-05T10:00:00.000Z',
        },
        {
          id: 'message-b',
          turnId: 'turn-b',
          role: 'user',
          createdAt: '2026-10-05T10:00:00.000Z',
        },
      ],
      parts: [
        {
          id: 'part-a',
          messageId: 'message-a',
          orderIndex: 0,
          type: 'text',
          textContent: 'First input',
          toolName: null,
        },
        {
          id: 'part-b',
          messageId: 'message-b',
          orderIndex: 0,
          type: 'text',
          textContent: 'Second input',
          toolName: null,
        },
      ],
    });

    const runs = await service.findAgentRuns({
      workspaceId: 'workspace-id',
      workspaceMemberId: 'member-id',
      agentId: 'agent-id',
      limit: 10,
    });

    expect(runs.map((run) => run.input)).toEqual([
      'First input',
      'Second input',
    ]);
    expect(messageRepository.find).toHaveBeenCalledWith(
      'workspace-id',
      expect.objectContaining({ where: { turnId: In(['turn-a', 'turn-b']) } }),
    );
    const [partWorkspaceId, partQuery] =
      messagePartRepository.find.mock.calls[0];

    expect(partWorkspaceId).toBe('workspace-id');
    expect(partQuery.select).not.toContain('toolInput');
    expect(partQuery.select).not.toContain('toolOutput');
  });

  it('lists a run that paused once, with the turns that continued it', async () => {
    const { service, turnRepository } = buildService({
      turns: [buildTurn({ id: 'turn-b' }), buildTurn({ id: 'turn-a' })],
      continuationTurns: [
        buildTurn({ id: 'turn-a-continued', runId: 'turn-a' }),
        buildTurn({
          id: 'turn-a-continued-again',
          runId: 'turn-a',
          status: AgentTurnStatus.FAILED,
        }),
      ],
      messages: [
        {
          id: 'message-a',
          turnId: 'turn-a',
          role: 'user',
          createdAt: '2026-10-05T10:00:00.000Z',
        },
        {
          id: 'message-a-continued',
          turnId: 'turn-a-continued',
          role: 'assistant',
          agentId: 'agent-id',
          createdAt: '2026-10-06T10:00:00.000Z',
        },
      ],
      parts: [
        {
          id: 'part-a',
          messageId: 'message-a',
          orderIndex: 0,
          type: 'text',
          textContent: 'Follow up tomorrow',
          toolName: null,
        },
        {
          id: 'part-a-continued',
          messageId: 'message-a-continued',
          orderIndex: 0,
          type: 'text',
          textContent: 'Followed up',
          toolName: null,
        },
      ],
    });

    const runs = await service.findAgentRuns({
      workspaceId: 'workspace-id',
      workspaceMemberId: 'member-id',
      agentId: 'agent-id',
      limit: 10,
    });

    expect(
      runs.map(({ id, status, input, reply }) => ({
        id,
        status,
        input,
        reply,
      })),
    ).toEqual([
      {
        id: 'turn-b',
        status: AgentTurnStatus.COMPLETED,
        input: null,
        reply: null,
      },
      {
        id: 'turn-a',
        status: AgentTurnStatus.FAILED,
        input: 'Follow up tomorrow',
        reply: 'Followed up',
      },
    ]);
    expect(turnRepository.find.mock.calls[0][1].where).toEqual({
      agentId: 'agent-id',
      runId: IsNull(),
    });
    expect(turnRepository.find.mock.calls[1][1].where).toMatchObject({
      agentId: 'agent-id',
      runId: In(['turn-b', 'turn-a']),
    });
  });

  it('reads no messages when the agent has no runs', async () => {
    const { service, messageRepository, messagePartRepository } = buildService({
      turns: [],
      messages: [],
      parts: [],
    });

    expect(
      await service.findAgentRuns({
        workspaceId: 'workspace-id',
        workspaceMemberId: 'member-id',
        agentId: 'agent-id',
        limit: 10,
      }),
    ).toEqual([]);
    expect(messageRepository.find).not.toHaveBeenCalled();
    expect(messagePartRepository.find).not.toHaveBeenCalled();
  });

  it('flags only the conversations the member can open', async () => {
    const { service, inboxSharingService } = buildService({
      turns: [buildTurn({ id: 'turn-a' }), buildTurn({ id: 'turn-b' })],
      messages: [],
      parts: [],
      readableThreadIds: ['thread-of-turn-a'],
    });

    const runs = await service.findAgentRuns({
      workspaceId: 'workspace-id',
      workspaceMemberId: 'member-id',
      agentId: 'agent-id',
      limit: 10,
    });

    expect(runs.map((run) => run.canReadThread)).toEqual([true, false]);
    expect(inboxSharingService.findReadableThreadIds).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      workspaceMemberId: 'member-id',
      threadIds: ['thread-of-turn-a', 'thread-of-turn-b'],
    });
  });

  it('does not offer to open a deleted conversation', async () => {
    const { service, inboxSharingService } = buildService({
      turns: [
        buildTurn({ id: 'turn-a' }),
        buildTurn({ id: 'turn-b', deletedAt: '2026-10-06T10:00:00.000Z' }),
      ],
      messages: [],
      parts: [],
      readableThreadIds: ['thread-of-turn-a', 'thread-of-turn-b'],
    });

    const runs = await service.findAgentRuns({
      workspaceId: 'workspace-id',
      workspaceMemberId: 'member-id',
      agentId: 'agent-id',
      limit: 10,
    });

    expect(runs.map((run) => run.canReadThread)).toEqual([true, false]);
    expect(inboxSharingService.findReadableThreadIds).toHaveBeenCalledWith(
      expect.objectContaining({ threadIds: ['thread-of-turn-a'] }),
    );
  });

  it('opens no conversation for a caller without a workspace member', async () => {
    const { service, inboxSharingService } = buildService({
      turns: [buildTurn({ id: 'turn-a' })],
      messages: [],
      parts: [],
      readableThreadIds: ['thread-of-turn-a'],
    });

    const runs = await service.findAgentRuns({
      workspaceId: 'workspace-id',
      workspaceMemberId: undefined,
      agentId: 'agent-id',
      limit: 10,
    });

    expect(runs.map((run) => run.canReadThread)).toEqual([false]);
    expect(inboxSharingService.findReadableThreadIds).not.toHaveBeenCalled();
  });

  it('still lists the runs of a member without AI chat access', async () => {
    const { service, inboxSharingService } = buildService({
      turns: [buildTurn({ id: 'turn-a' })],
      messages: [],
      parts: [],
    });

    inboxSharingService.findReadableThreadIds.mockRejectedValue(
      new AiException('Thread not found', AiExceptionCode.THREAD_NOT_FOUND),
    );

    const runs = await service.findAgentRuns({
      workspaceId: 'workspace-id',
      workspaceMemberId: 'member-id',
      agentId: 'agent-id',
      limit: 10,
    });

    expect(runs.map((run) => run.canReadThread)).toEqual([false]);
  });
});
