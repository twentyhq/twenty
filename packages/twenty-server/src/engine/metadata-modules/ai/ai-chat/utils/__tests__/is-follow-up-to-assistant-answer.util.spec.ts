import { isFollowUpToAssistantAnswer } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-follow-up-to-assistant-answer.util';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';

const fromMember = (senderWorkspaceMemberId: string) => ({
  role: AgentMessageRole.USER,
  senderWorkspaceMemberId,
});
const FROM_ASSISTANT = {
  role: AgentMessageRole.ASSISTANT,
  senderWorkspaceMemberId: null,
};

describe('isFollowUpToAssistantAnswer', () => {
  it('is a follow-up when the assistant just answered the sender', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [FROM_ASSISTANT, fromMember('tim')],
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(true);
  });

  it('looks past consecutive assistant messages to the question they answer', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [
          FROM_ASSISTANT,
          FROM_ASSISTANT,
          fromMember('tim'),
        ],
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(true);
  });

  it('is not a follow-up when the assistant answered someone else', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [FROM_ASSISTANT, fromMember('jony')],
        senderWorkspaceMemberId: 'tim',
      }),
    ).toBe(false);
  });

  it('is not a follow-up once a person wrote after the assistant', () => {
    expect(
      isFollowUpToAssistantAnswer({
        recentMessagesNewestFirst: [
          fromMember('jony'),
          FROM_ASSISTANT,
          fromMember('tim'),
        ],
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
