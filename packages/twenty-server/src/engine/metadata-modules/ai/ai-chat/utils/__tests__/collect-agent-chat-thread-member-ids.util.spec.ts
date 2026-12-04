import { collectAgentChatThreadMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/collect-agent-chat-thread-member-ids.util';

const EMPTY_THREAD = {
  workspaceMemberId: null,
  writerWorkspaceMemberIds: null,
  directMessageFirstWorkspaceMemberId: null,
  directMessageSecondWorkspaceMemberId: null,
};

describe('collectAgentChatThreadMemberIds', () => {
  it('counts the owner who is also the sender once', () => {
    expect(
      collectAgentChatThreadMemberIds({
        thread: {
          ...EMPTY_THREAD,
          workspaceMemberId: 'tim',
          writerWorkspaceMemberIds: ['tim'],
        },
        senderWorkspaceMemberId: 'tim',
      }),
    ).toEqual(['tim']);
  });

  it('includes both members of a direct message before the other one writes', () => {
    expect(
      collectAgentChatThreadMemberIds({
        thread: {
          ...EMPTY_THREAD,
          directMessageFirstWorkspaceMemberId: 'tim',
          directMessageSecondWorkspaceMemberId: 'jony',
        },
        senderWorkspaceMemberId: 'tim',
      }),
    ).toEqual(['tim', 'jony']);
  });

  it('includes writers other than the sender', () => {
    expect(
      collectAgentChatThreadMemberIds({
        thread: { ...EMPTY_THREAD, writerWorkspaceMemberIds: ['jony'] },
        senderWorkspaceMemberId: 'tim',
      }),
    ).toEqual(['jony', 'tim']);
  });

  it('returns nothing for an ownerless thread without a known sender', () => {
    expect(
      collectAgentChatThreadMemberIds({
        thread: EMPTY_THREAD,
        senderWorkspaceMemberId: null,
      }),
    ).toEqual([]);
  });
});
