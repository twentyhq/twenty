import { type InboxChatAttention } from '@/inbox/types/InboxChatAttention';

export const getInboxChatAttention = ({
  isNeedingYou,
  hasUnread,
}: {
  isNeedingYou: boolean;
  hasUnread: boolean;
}): InboxChatAttention | null => {
  if (isNeedingYou) {
    return 'needs-you';
  }

  return hasUnread ? 'unread' : null;
};
