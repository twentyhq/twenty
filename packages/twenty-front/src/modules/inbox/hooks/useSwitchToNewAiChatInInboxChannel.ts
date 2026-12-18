import { useStore } from 'jotai';

import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { activeInboxViewSelector } from '@/inbox/states/selectors/activeInboxViewSelector';
import { inboxSelectedChannelViewSelector } from '@/inbox/states/selectors/inboxSelectedChannelViewSelector';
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
    const inboxView =
      store.get(activeInboxViewSelector.atom) ??
      store.get(inboxSelectedChannelViewSelector.atom);

    return switchToNewAiChat({
      inboxChannelId: isAiChatInboxEnabled
        ? (inboxView?.channelId ?? null)
        : null,
    });
  };

  return { switchToNewAiChat: switchToNewChatInInboxChannel };
};
