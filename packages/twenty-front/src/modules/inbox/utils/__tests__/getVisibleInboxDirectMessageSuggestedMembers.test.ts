import { INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT } from '@/inbox/constants/InboxDirectMessagesCollapsedMaxCount';
import { type InboxDirectMessageMember } from '@/inbox/types/InboxDirectMessageMember';
import { getVisibleInboxDirectMessageSuggestedMembers } from '@/inbox/utils/getVisibleInboxDirectMessageSuggestedMembers';

const SUGGESTED_MEMBERS: InboxDirectMessageMember[] = Array.from(
  { length: INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT + 3 },
  (_, index) => ({
    workspaceMemberId: `member-${index}`,
    name: `Member ${index}`,
  }),
);

const getVisibleMemberIds = ({
  directMessageCount,
  visibleItemLimit,
}: {
  directMessageCount: number;
  visibleItemLimit?: number | null;
}) =>
  getVisibleInboxDirectMessageSuggestedMembers({
    suggestedMembers: SUGGESTED_MEMBERS,
    directMessageCount,
    visibleItemLimit,
  }).map(({ workspaceMemberId }) => workspaceMemberId);

describe('getVisibleInboxDirectMessageSuggestedMembers', () => {
  it('fills the rows left free by the direct messages', () => {
    expect(
      getVisibleMemberIds({
        directMessageCount: INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT - 2,
      }),
    ).toEqual(['member-0', 'member-1']);
  });

  it('suggests nobody once the direct messages fill or overflow the rows', () => {
    expect(
      getVisibleMemberIds({
        directMessageCount: INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT,
      }),
    ).toEqual([]);
    expect(
      getVisibleMemberIds({ directMessageCount: 4, visibleItemLimit: 3 }),
    ).toEqual([]);
  });

  it('follows the section limit when it is set', () => {
    expect(
      getVisibleMemberIds({ directMessageCount: 1, visibleItemLimit: 7 }),
    ).toHaveLength(6);
    expect(
      getVisibleMemberIds({ directMessageCount: 1, visibleItemLimit: 2 }),
    ).toEqual(['member-0']);
  });

  it('falls back to the default count when the section has no limit', () => {
    expect(
      getVisibleMemberIds({ directMessageCount: 0, visibleItemLimit: null }),
    ).toHaveLength(INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT);
  });
});
