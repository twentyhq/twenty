import { useStore } from 'jotai';

import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { inboxListPaneViewScopeSelector } from '@/inbox/states/selectors/inboxListPaneViewScopeSelector';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useSwitchToNewAiChatInInboxChannel = (
  params: Parameters<typeof useSwitchToNewAiChat>[0] = {},
) => {
  const store = useStore();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const { switchToNewAiChat } = useSwitchToNewAiChat(params);

  const switchToNewChatInInboxChannel = () => {
    const inboxListPaneViewScope = store.get(
      inboxListPaneViewScopeSelector.atom,
    );

    return switchToNewAiChat({
      inboxChannelId: isAiChatInboxEnabled
        ? inboxListPaneViewScope?.channelId
        : null,
    });
  };

  return { switchToNewAiChat: switchToNewChatInInboxChannel };
};
