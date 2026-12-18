import { useStore } from 'jotai';

import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { activeInboxViewComponentSelector } from '@/inbox/states/selectors/activeInboxViewComponentSelector';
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
    const inboxView = store.get(
      activeInboxViewComponentSelector.selectorFamily({
        instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
      }),
    );

    return switchToNewAiChat({
      inboxChannelId: isAiChatInboxEnabled ? inboxView?.channelId : null,
    });
  };

  return { switchToNewAiChat: switchToNewChatInInboxChannel };
};
