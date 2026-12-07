import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';

const WORKSPACE_ID = 'workspace-id';

describe('AgentRunSuspensionService recordWaitOutcome', () => {
  it('ends the turn of the wait calls it closed, and leaves one closed meanwhile to whoever closed it', async () => {
    const messageRepository = {
      find: jest
        .fn()
        .mockResolvedValue([
          { id: 'closed-message-id' },
          { id: 'lost-message-id' },
        ]),
    };
    const messagePartRepository = {
      find: jest.fn().mockResolvedValue([
        { id: 'closed-part-id', messageId: 'closed-message-id' },
        { id: 'other-closed-part-id', messageId: 'closed-message-id' },
        { id: 'lost-part-id', messageId: 'lost-message-id' },
      ]),
      update: jest.fn(async (_workspaceId: string, { id }: { id: string }) => ({
        affected: id === 'lost-part-id' ? 0 : 1,
      })),
    };
    const turnRecorderService = {
      endWaitingTurn: jest.fn().mockResolvedValue(undefined),
    };

    const service = new AgentRunSuspensionService(
      {} as never,
      {} as never,
      messageRepository as never,
      messagePartRepository as never,
      {} as never,
      turnRecorderService as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await service.recordWaitOutcome({
      workspaceId: WORKSPACE_ID,
      threadId: 'thread-id',
      outcome: { type: 'TIME_ELAPSED' },
    });

    expect(messagePartRepository.update).toHaveBeenCalledWith(
      WORKSPACE_ID,
      expect.objectContaining({ id: 'closed-part-id' }),
      {
        toolOutput: expect.objectContaining({
          result: { status: 'completed' },
        }),
      },
    );
    expect(turnRecorderService.endWaitingTurn.mock.calls).toEqual([
      [
        {
          workspaceId: WORKSPACE_ID,
          messageId: 'closed-message-id',
          status: AgentTurnStatus.COMPLETED,
        },
      ],
    ]);
  });
});
