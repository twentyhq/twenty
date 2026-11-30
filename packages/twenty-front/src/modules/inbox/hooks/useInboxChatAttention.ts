import { useInboxOpenThreadsSummary } from '@/inbox/hooks/useInboxOpenThreadsSummary';
import { getInboxChatAttentions } from '@/inbox/utils/getInboxChatAttentions';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useInboxChatAttention = () => {
  const summary = useInboxOpenThreadsSummary();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  if (!isAiChatInboxEnabled) {
    return { chatAttention: null, triageChatAttention: null };
  }

  return getInboxChatAttentions(summary);
};
