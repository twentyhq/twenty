import { isFollowUpToAssistantAnswer } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-follow-up-to-assistant-answer.util';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';

const fromMember = (senderWorkspaceMemberId: string, turnId = 'turn-1') => ({
  role: AgentMessageRole.USER,
  turnId,
  senderWorkspaceMemberId,
  senderApplicationId: null,
});
const fromAssistant = (turnId = 'turn-1') => ({
  role: AgentMessageRole.ASSISTANT,
  turnId,
  senderWorkspaceMemberId: null,
  senderApplicationId: null,
});
const FROM_APPLICATION = {
  ...fromAssistant(),
  senderApplicationId: 'inbox-application',
};

describe('isFollowUpToAssistantAnswer', () => {
  it('is a follow-up when the assistant just answered the sender', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [fromAssistant(), fromMember('tim')],
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(true);
  });

  it('looks past consecutive assistant messages of the same turn', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [
          fromAssistant(),
          fromAssistant(),
          fromMember('tim'),
        ],
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(true);
  });

  it('is not a follow-up when the assistant answered someone else', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [fromAssistant(), fromMember('jony')],
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(false);
  });

  it('is not a follow-up once a person wrote after the assistant', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [
          fromMember('jony', 'turn-2'),
          fromAssistant(),
          fromMember('tim'),
        ],
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(false);
  });

  it('keeps the answer with the turn it belongs to when someone wrote while the assistant answered', () => {
    const recentMessagesNewestFirst = [
      fromAssistant(),
      fromMember('jony', 'turn-2'),
      fromMember('tim'),
    ];

    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst,
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(true);
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst,
        senderWorkspaceMemberId: 'jony',
      }),
    ).toBe(false);
  });

  it('is not a follow-up to an inbox application message', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [FROM_APPLICATION, fromMember('tim')],
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(false);
  });

  it('is not a follow-up in an empty conversation', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [],
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(false);
  });
});
