import { getInboxThreadMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-inbox-thread-member-ids.util';

describe('getInboxThreadMemberIds', () => {
  it('lists the owner then the writers, once each', () => {
    expect(
      getInboxThreadMemberIds({
        workspaceMemberId: 'etienne',
        directMessageFirstWorkspaceMemberId: null,
        directMessageSecondWorkspaceMemberId: null,
        writerWorkspaceMemberIds: ['ada', 'etienne', 'felix'],
      }),
    ).toEqual(['etienne', 'ada', 'felix']);
  });

  it('lists both members of a direct message', () => {
    expect(
      getInboxThreadMemberIds({
        workspaceMemberId: null,
        directMessageFirstWorkspaceMemberId: 'etienne',
        directMessageSecondWorkspaceMemberId: 'felix',
        writerWorkspaceMemberIds: null,
      }),
    ).toEqual(['etienne', 'felix']);
  });
});
