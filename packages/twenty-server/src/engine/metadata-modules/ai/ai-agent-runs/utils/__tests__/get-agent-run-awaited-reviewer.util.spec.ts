import { getAgentRunAwaitedReviewer } from 'src/engine/metadata-modules/ai/ai-agent-runs/utils/get-agent-run-awaited-reviewer.util';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';

const askingThread = {
  pendingQuestionMessageId: 'message-id',
  assigneeId: null,
  channelId: null,
  workspaceMemberId: 'owner-id',
};
const NOBODY = {
  waitingForWorkspaceMemberId: null,
  waitingForInboxChannelId: null,
};

describe('getAgentRunAwaitedReviewer', () => {
  it.each([
    [
      'the owner of the conversation',
      askingThread,
      { ...NOBODY, waitingForWorkspaceMemberId: 'owner-id' },
    ],
    [
      'the channel of a conversation nobody has taken',
      { ...askingThread, channelId: 'channel-id', workspaceMemberId: null },
      { ...NOBODY, waitingForInboxChannelId: 'channel-id' },
    ],
    [
      'the assignee of a channel conversation',
      { ...askingThread, channelId: 'channel-id', assigneeId: 'assignee-id' },
      { ...NOBODY, waitingForWorkspaceMemberId: 'assignee-id' },
    ],
    [
      'nobody when the run waits for an event',
      { ...askingThread, pendingQuestionMessageId: null },
      NOBODY,
    ],
    ['nobody without a conversation', null, NOBODY],
  ])('names %s', (_, thread, expected) => {
    expect(
      getAgentRunAwaitedReviewer({
        status: AgentTurnStatus.WAITING_FOR_INPUT,
        thread,
      }),
    ).toEqual(expected);
  });

  it('names nobody for an earlier turn of a conversation that is waiting', () => {
    expect(
      getAgentRunAwaitedReviewer({
        status: AgentTurnStatus.COMPLETED,
        thread: askingThread,
      }),
    ).toEqual(NOBODY);
  });
});
