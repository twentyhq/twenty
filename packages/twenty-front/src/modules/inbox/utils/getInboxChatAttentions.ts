import { getInboxChatAttention } from '@/inbox/utils/getInboxChatAttention';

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
