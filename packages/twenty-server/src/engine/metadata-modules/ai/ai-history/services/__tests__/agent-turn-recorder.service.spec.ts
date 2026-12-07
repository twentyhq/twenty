import { Logger } from '@nestjs/common';

import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';

import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { AgentTurnRecorderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-recorder.service';

const WORKSPACE_ID = 'workspace-id';
const TURN_ID = 'turn-id';
const THREAD_ID = 'thread-id';
const STREAM_ID = 'stream-id';
const NOW = '2026-12-07T10:00:00.000Z';
const FIRST_START = '2026-12-01T08:00:00.000Z';

const DEFAULT_CREATOR: ActorMetadata = {
  source: FieldActorSource.SYSTEM,
  workspaceMemberId: null,
  name: 'System',
  context: {},
};
const MEMBER_CREATOR: ActorMetadata = {
  source: FieldActorSource.MANUAL,
  workspaceMemberId: 'member-id',
  name: 'Ada Lovelace',
  context: {},
};
const USAGE = {
  inputTokens: 1,
  outputTokens: 2,
  cacheReadTokens: 3,
  cacheCreationTokens: 4,
  inputCredits: 5.5,
  outputCredits: 6,
};

const buildService = ({
  turn = null,
  thread = null,
  updatedRecordCount = 1,
}: {
  turn?: Record<string, unknown> | null;
  thread?: Record<string, unknown> | null;
  updatedRecordCount?: number;
} = {}) => {
  const turnRepository = {
    findOne: jest.fn().mockResolvedValue(turn),
    update: jest.fn().mockResolvedValue({ affected: updatedRecordCount }),
  };
  const threadRepository = { findOne: jest.fn().mockResolvedValue(thread) };
  const scope = { update: jest.fn().mockResolvedValue(updatedRecordCount) };
  const transactionService = {
    run: jest.fn().mockImplementation(({ work }) => work(scope)),
  };

  const service = new AgentTurnRecorderService(
    turnRepository as never,
    threadRepository as never,
    {} as never,
    transactionService as never,
  );

  return { service, turnRepository, scope, transactionService };
};

describe('AgentTurnRecorderService', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('markRunning', () => {
    it('leaves the turn to the stream that took the claim', async () => {
      const { service, turnRepository } = buildService({
        turn: { id: TURN_ID, startedAt: null, createdBy: DEFAULT_CREATOR },
        thread: { id: THREAD_ID, activeStreamId: 'other-stream-id' },
      });

      await expect(
        service.markRunning({
          workspaceId: WORKSPACE_ID,
          turnId: TURN_ID,
          streamClaim: { threadId: THREAD_ID, streamId: STREAM_ID },
        }),
      ).resolves.toBe(false);
      expect(turnRepository.update).not.toHaveBeenCalled();
    });

    it('gives a turn carrying the default creator to whoever runs it, and keeps its first start', async () => {
      const { service, turnRepository } = buildService({
        turn: {
          id: TURN_ID,
          startedAt: FIRST_START,
          createdBy: DEFAULT_CREATOR,
        },
        thread: { id: THREAD_ID, activeStreamId: STREAM_ID },
      });

      await expect(
        service.markRunning({
          workspaceId: WORKSPACE_ID,
          turnId: TURN_ID,
          modelId: 'model-id',
          createdBy: MEMBER_CREATOR,
          isBuiltInAssistant: true,
          streamClaim: { threadId: THREAD_ID, streamId: STREAM_ID },
        }),
      ).resolves.toBe(true);
      expect(turnRepository.update).toHaveBeenCalledWith(
        WORKSPACE_ID,
        { id: TURN_ID },
        {
          status: AgentTurnStatus.RUNNING,
          startedAt: FIRST_START,
          endedAt: null,
          error: null,
          modelId: 'model-id',
          createdBy: {
            ...MEMBER_CREATOR,
            context: { isBuiltInAssistant: true },
          },
        },
      );
    });

    it('keeps the creator a turn already has', async () => {
      const { service, turnRepository } = buildService({
        turn: { id: TURN_ID, startedAt: null, createdBy: MEMBER_CREATOR },
      });

      await service.markRunning({
        workspaceId: WORKSPACE_ID,
        turnId: TURN_ID,
        createdBy: { ...MEMBER_CREATOR, workspaceMemberId: 'other-member-id' },
      });

      expect(turnRepository.update).toHaveBeenCalledWith(
        WORKSPACE_ID,
        { id: TURN_ID },
        {
          status: AgentTurnStatus.RUNNING,
          startedAt: NOW,
          endedAt: null,
          error: null,
          createdBy: MEMBER_CREATOR,
        },
      );
    });
  });

  describe('recordUsage', () => {
    it('adds the usage to totals that are empty or read back as strings', async () => {
      const { service, scope } = buildService({
        turn: {
          id: TURN_ID,
          inputTokens: null,
          outputTokens: 10,
          cacheReadTokens: null,
          cacheCreationTokens: '5',
          inputCredits: null,
          outputCredits: '1.5',
        },
        thread: {
          id: THREAD_ID,
          totalInputTokens: 100,
          totalOutputTokens: 200,
          totalCacheReadTokens: '30',
          totalCacheCreationTokens: '40',
          totalInputCredits: '1000.5',
          totalOutputCredits: '2000',
        },
      });

      await service.recordUsage({
        workspaceId: WORKSPACE_ID,
        turnId: TURN_ID,
        threadId: THREAD_ID,
        usage: USAGE,
      });

      expect(scope.update).toHaveBeenCalledWith({
        name: 'agentTurn',
        where: { id: TURN_ID },
        values: {
          inputTokens: 1,
          outputTokens: 12,
          cacheReadTokens: 3,
          cacheCreationTokens: 9,
          inputCredits: 5.5,
          outputCredits: 7.5,
        },
      });
      expect(scope.update).toHaveBeenCalledWith({
        name: 'agentChatThread',
        where: { id: THREAD_ID },
        values: {
          totalInputTokens: 101,
          totalOutputTokens: 202,
          totalCacheReadTokens: 33,
          totalCacheCreationTokens: 44,
          totalInputCredits: 1006,
          totalOutputCredits: 2006,
        },
      });
    });

    it('does not fail the reply when the usage cannot be written', async () => {
      const warn = jest
        .spyOn(Logger.prototype, 'warn')
        .mockImplementation(() => undefined);
      const { service, transactionService } = buildService({
        turn: { id: TURN_ID },
      });

      transactionService.run.mockRejectedValue(new Error('connection lost'));

      await expect(
        service.recordUsage({
          workspaceId: WORKSPACE_ID,
          turnId: TURN_ID,
          threadId: null,
          usage: USAGE,
        }),
      ).resolves.toBeUndefined();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('releaseStreamClaim', () => {
    const releaseStreamClaim = (service: AgentTurnRecorderService) =>
      service.releaseStreamClaim({
        workspaceId: WORKSPACE_ID,
        threadId: THREAD_ID,
        streamId: STREAM_ID,
        endRunningTurn: { status: AgentTurnStatus.CANCELLED },
      });

    it('ends the running turn of the thread whose claim it released', async () => {
      const { service, scope } = buildService();

      await expect(releaseStreamClaim(service)).resolves.toBe(true);
      expect(scope.update).toHaveBeenNthCalledWith(1, {
        name: 'agentChatThread',
        where: { id: THREAD_ID, activeStreamId: STREAM_ID },
        values: { activeStreamId: null },
      });
      expect(scope.update).toHaveBeenNthCalledWith(2, {
        name: 'agentTurn',
        where: { threadId: THREAD_ID, status: AgentTurnStatus.RUNNING },
        values: {
          status: AgentTurnStatus.CANCELLED,
          error: null,
          endedAt: NOW,
        },
      });
    });

    it('leaves the running turn to the stream that holds the thread', async () => {
      const { service, scope } = buildService({ updatedRecordCount: 0 });

      await expect(releaseStreamClaim(service)).resolves.toBe(false);
      expect(scope.update).toHaveBeenCalledTimes(1);
    });
  });
});
