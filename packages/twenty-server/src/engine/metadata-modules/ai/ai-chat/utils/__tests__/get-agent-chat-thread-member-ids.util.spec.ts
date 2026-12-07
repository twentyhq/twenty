import { getAgentChatThreadMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-chat-thread-member-ids.util';

describe('getAgentChatThreadMemberIds', () => {
  it('lists the owner then the writers, once each', () => {
    expect(
      getAgentChatThreadMemberIds({
        workspaceMemberId: 'etienne',
        directMessageFirstWorkspaceMemberId: null,
        directMessageSecondWorkspaceMemberId: null,
        writerWorkspaceMemberIds: ['ada', 'etienne', 'felix'],
      }),
    ).toEqual(['etienne', 'ada', 'felix']);
  });

  it('lists both members of a direct message', () => {
    expect(
      getAgentChatThreadMemberIds({
        workspaceMemberId: null,
        directMessageFirstWorkspaceMemberId: 'etienne',
        directMessageSecondWorkspaceMemberId: 'felix',
        writerWorkspaceMemberIds: null,
      }),
    ).toEqual(['etienne', 'felix']);
  });
});
