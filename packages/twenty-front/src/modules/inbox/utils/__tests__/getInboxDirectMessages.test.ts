import { getInboxDirectMessages } from '@/inbox/utils/getInboxDirectMessages';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const currentWorkspaceMemberId = mockedWorkspaceMemberData.id;

describe('getInboxDirectMessages', () => {
  it('keeps unread DMs and former members, suggesting only other members online first', () => {
    const { directMessages, suggestedMembers } = getInboxDirectMessages({
      currentWorkspaceMemberId,
      workspaceMembers: [
        mockedWorkspaceMemberData,
        ...['Alice', 'Bob', 'Chloe', 'David'].map((firstName) => ({
          ...mockedWorkspaceMemberData,
          id: firstName,
          name: { firstName, lastName: '' },
        })),
      ],
      onlineWorkspaceMemberIds: ['David'],
      threads: [
        {
          id: 'existing',
          title: null,
          deletedAt: null,
          directMessageFirstWorkspaceMemberId: 'Bob',
          directMessageSecondWorkspaceMemberId: currentWorkspaceMemberId,
          isUnread: true,
        },
        {
          id: 'former',
          title: null,
          deletedAt: null,
          directMessageFirstWorkspaceMemberId: currentWorkspaceMemberId,
          directMessageSecondWorkspaceMemberId: 'removed',
          isUnread: false,
        },
      ],
    });

    expect(directMessages).toMatchObject([
      { threadId: 'existing', peer: { name: 'Bob' }, isUnread: true },
      { threadId: 'former', peer: null, isUnread: false },
    ]);
    expect(suggestedMembers.map(({ name }) => name)).toEqual([
      'David',
      'Alice',
      'Chloe',
    ]);
  });
});
