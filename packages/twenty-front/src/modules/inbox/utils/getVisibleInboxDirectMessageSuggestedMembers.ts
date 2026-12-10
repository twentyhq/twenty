import { INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT } from '@/inbox/constants/InboxDirectMessagesCollapsedMaxCount';
import { type InboxDirectMessageMember } from '@/inbox/types/InboxDirectMessageMember';

export const getVisibleInboxDirectMessageSuggestedMembers = ({
  suggestedMembers,
  directMessageCount,
  visibleItemLimit,
}: {
  suggestedMembers: readonly InboxDirectMessageMember[];
  directMessageCount: number;
  visibleItemLimit?: number | null;
}) =>
  suggestedMembers.slice(
    0,
    Math.max(
      0,
      (visibleItemLimit ?? INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT) -
        directMessageCount,
    ),
  );
