import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { ToolCallAnswerRecorderService } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/services/tool-call-answer-recorder.service';

const buildService = () => {
  const threadRecordEventService = {
    emitPendingQuestionCleared: jest.fn().mockResolvedValue(undefined),
  };
  const repositories = {
    inboxMessagePart: {
      findOne: jest.fn(),
      update: jest.fn().mockResolvedValue({ generatedMaps: [] }),
    },
    inboxThread: {
      update: jest.fn().mockResolvedValue({ generatedMaps: [] }),
    },
    inboxMessage: {
      findOne: jest
        .fn()
        .mockResolvedValue({ id: 'question-message-id', turnId: 'turn-id' }),
    },
    agentTurn: {
      update: jest.fn().mockResolvedValue({ generatedMaps: [] }),
    },
  };
  const scope = {
    getRepositoryWithoutPermissionChecks: (name: keyof typeof repositories) =>
      repositories[name],
  };
  const workspaceOrmManager = {
    executeTransactionInWorkspaceContext: jest.fn(
      (work: (transactionScope: typeof scope) => Promise<unknown>) =>
        work(scope),
    ),
  };
  const participantService = {
    resolveMention: jest.fn(
      async ({
        threadId,
        writeResponse,
      }: {
        threadId: string;
        writeResponse: (context: {
          scope: typeof scope;
          threadId: string;
        }) => Promise<void>;
      }) => writeResponse({ scope, threadId }),
    ),
  };

  const service = new ToolCallAnswerRecorderService(
    {} as never,
    threadRecordEventService as never,
    participantService as never,
    workspaceOrmManager as never,
  );

  return { service, repositories, threadRecordEventService };
};

describe('ToolCallAnswerRecorderService recordToolCallAnswer', () => {
  const answerArguments = {
    threadId: 'thread-id',
    messageId: 'question-message-id',
    partId: 'part-id',
    toolOutput: { result: { status: 'answered' } },
    workspaceId: 'workspace-id',
    resolveMentionForWorkspaceMemberId: null,
  };

  it('ends the waiting turn and tells open chat lists once the last answer stops the wait', async () => {
    const { service, repositories, threadRecordEventService } = buildService();

    repositories.inboxThread.update.mockResolvedValueOnce({
      generatedMaps: [{ id: 'thread-id' }],
    });

    await service.recordToolCallAnswer({
      ...answerArguments,
      isLastAnswer: true,
    });

    expect(repositories.agentTurn.update).toHaveBeenCalledWith(
      { id: 'turn-id', status: AgentTurnStatus.WAITING_FOR_INPUT },
      expect.objectContaining({ status: AgentTurnStatus.COMPLETED }),
    );
    expect(
      threadRecordEventService.emitPendingQuestionCleared,
    ).toHaveBeenCalledTimes(1);
  });

  it('stays quiet when another caller already stopped the wait', async () => {
    const { service, repositories, threadRecordEventService } = buildService();

    await service.recordToolCallAnswer({
      ...answerArguments,
      isLastAnswer: true,
    });

    expect(repositories.agentTurn.update).not.toHaveBeenCalled();
    expect(
      threadRecordEventService.emitPendingQuestionCleared,
    ).not.toHaveBeenCalled();
  });

  it('stays quiet while other calls still wait on an answer', async () => {
    const { service, repositories, threadRecordEventService } = buildService();

    await service.recordToolCallAnswer({
      ...answerArguments,
      isLastAnswer: false,
    });

    expect(repositories.inboxThread.update).not.toHaveBeenCalled();
    expect(
      threadRecordEventService.emitPendingQuestionCleared,
    ).not.toHaveBeenCalled();
  });
});

describe('ToolCallAnswerRecorderService claimToolCallAnswerOrThrow', () => {
  const claimArguments = {
    threadId: 'thread-id',
    partId: 'part-id',
    toolOutput: { result: { status: 'running' } },
    workspaceId: 'workspace-id',
    workspaceMemberId: 'workspace-member-id',
  };

  it('refuses a second answer once another one claimed the call', async () => {
    const { service, repositories } = buildService();

    repositories.inboxMessagePart.findOne.mockResolvedValueOnce({
      id: 'part-id',
      toolOutput: { result: { status: 'pending' }, question: 'Proceed?' },
    });

    await expect(
      service.claimToolCallAnswerOrThrow(claimArguments),
    ).rejects.toThrow();
  });

  it('keeps the rest of the call output when claiming it', async () => {
    const { service, repositories } = buildService();

    repositories.inboxMessagePart.findOne.mockResolvedValueOnce({
      id: 'part-id',
      toolOutput: { result: { status: 'pending' }, question: 'Proceed?' },
    });
    repositories.inboxMessagePart.update.mockResolvedValueOnce({
      generatedMaps: [{ id: 'part-id' }],
    });

    await service.claimToolCallAnswerOrThrow(claimArguments);

    expect(repositories.inboxMessagePart.update).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'part-id' }),
      {
        toolOutput: { result: { status: 'running' }, question: 'Proceed?' },
      },
    );
  });
});
