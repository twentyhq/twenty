import { useInboxOpenThreadsSummary } from '@/inbox/hooks/useInboxOpenThreadsSummary';
import { type InboxChatAttention } from '@/inbox/types/InboxChatAttention';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useInboxChatAttention = () => {
  const {
    unreadOpenThreadCount,
    unreadTriageThreadCount,
    hasUnreadNeedsInputThread,
    hasUnreadMentionThread,
    hasUnreadAssignedThread,
    hasUnreadDirectMessageThread,
  } = useInboxOpenThreadsSummary();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  const isTriageNeedingYou =
    hasUnreadNeedsInputThread ||
    hasUnreadMentionThread ||
    hasUnreadAssignedThread;

  const getAttention = ({
    isNeedingYou,
    hasUnread,
  }: {
    isNeedingYou: boolean;
    hasUnread: boolean;
  }): InboxChatAttention | null => {
    if (!isAiChatInboxEnabled) {
      return null;
    }

    if (isNeedingYou) {
      return 'needs-you';
    }

    return hasUnread ? 'unread' : null;
  };

  return {
    chatAttention: getAttention({
      isNeedingYou: isTriageNeedingYou || hasUnreadDirectMessageThread,
      hasUnread: unreadOpenThreadCount > 0,
    }),
    triageChatAttention: getAttention({
      isNeedingYou: isTriageNeedingYou,
      hasUnread: unreadTriageThreadCount > 0,
    }),
  };
};
