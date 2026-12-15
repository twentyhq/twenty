import { isMessageReachingOtherMembers } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-message-reaching-other-members.util';

const THREAD_ID = '20202020-0000-4000-8000-000000000001';
const CHANNEL_ID = '20202020-0000-4000-8000-000000000002';
const MEMBER_ID = '20202020-0000-4000-8000-000000000003';

const NO_ADDRESSING = {
  mentionedWorkspaceMemberIds: [],
  initialRecipientWorkspaceMemberIds: [],
};

describe('isMessageReachingOtherMembers', () => {
  it.each([undefined, null])(
    'is false for a chat with the assistant alone when the channel is %s',
    (channelId) => {
      expect(
        isMessageReachingOtherMembers({
          target: { threadId: THREAD_ID, channelId },
          addressing: NO_ADDRESSING,
        }),
      ).toBe(false);
    },
  );

  it('is true when the chat is filed in a channel', () => {
    expect(
      isMessageReachingOtherMembers({
        target: { threadId: THREAD_ID, channelId: CHANNEL_ID },
        addressing: NO_ADDRESSING,
      }),
    ).toBe(true);
  });

  it('is true when the message mentions a member', () => {
    expect(
      isMessageReachingOtherMembers({
        target: { threadId: THREAD_ID },
        addressing: {
          ...NO_ADDRESSING,
          mentionedWorkspaceMemberIds: [MEMBER_ID],
        },
      }),
    ).toBe(true);
  });

  it('is true when the message has recipients', () => {
    expect(
      isMessageReachingOtherMembers({
        target: { threadId: THREAD_ID },
        addressing: {
          ...NO_ADDRESSING,
          initialRecipientWorkspaceMemberIds: [MEMBER_ID],
        },
      }),
    ).toBe(true);
  });
});
