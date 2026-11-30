import { type InboxChatAttention } from '@/inbox/types/InboxChatAttention';

const getInboxChatAttention = ({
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

export const getInboxChatAttentions = ({
  unreadOpenThreadCount,
  unreadTriageThreadCount,
  hasUnreadNeedsInputThread,
  hasUnreadMentionThread,
  hasUnreadAssignedThread,
  hasUnreadDirectMessageThread,
}: {
  unreadOpenThreadCount: number;
  unreadTriageThreadCount: number;
  hasUnreadNeedsInputThread: boolean;
  hasUnreadMentionThread: boolean;
  hasUnreadAssignedThread: boolean;
  hasUnreadDirectMessageThread: boolean;
}) => {
  const isTriageNeedingYou =
    hasUnreadNeedsInputThread ||
    hasUnreadMentionThread ||
    hasUnreadAssignedThread;

  return {
    chatAttention: getInboxChatAttention({
      isNeedingYou: isTriageNeedingYou || hasUnreadDirectMessageThread,
      hasUnread: unreadOpenThreadCount > 0,
    }),
    triageChatAttention: getInboxChatAttention({
      isNeedingYou: isTriageNeedingYou,
      hasUnread: unreadTriageThreadCount > 0,
    }),
  };
};
