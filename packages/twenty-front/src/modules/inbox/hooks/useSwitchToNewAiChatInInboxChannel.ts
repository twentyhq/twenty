import { useStore } from 'jotai';

import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { shouldUseInboxRecordRoutesSelector } from '@/ai-chat/states/selectors/shouldUseInboxRecordRoutesSelector';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { inboxChannelIdOnScreenFamilySelector } from '@/inbox/states/selectors/inboxChannelIdOnScreenFamilySelector';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { isInboxPath } from '~/utils/isInboxPath';

export const useSwitchToNewAiChatInInboxChannel = (
  params: Parameters<typeof useSwitchToNewAiChat>[0] = {},
) => {
  const store = useStore();
  const contextStoreInstanceId = useContextStoreInstanceId();
  const workspaceSurface = useWorkspaceSurface();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const { switchToNewAiChat } = useSwitchToNewAiChat(params);

  const switchToNewChatInInboxChannel = () => {
    const shouldUseInboxRecordRoutes = store.get(
      shouldUseInboxRecordRoutesSelector.atom,
    );
    // TODO(@bosiraphael): keep only the inbox check with IS_INBOX_VIEWS_ENABLED, the sidebar channel applies on every page until then
    const isChannelOnScreenUsable =
      !shouldUseInboxRecordRoutes ||
      isInboxPath({
        pathname: window.location.pathname,
        shouldUseInboxRecordRoutes,
      });

    return switchToNewAiChat({
      inboxChannelId:
        isAiChatInboxEnabled && isChannelOnScreenUsable
          ? store.get(
              inboxChannelIdOnScreenFamilySelector.selectorFamily({
                contextStoreInstanceId,
                surfaceContextStoreInstanceId: workspaceSurface.instanceId,
              }),
            )
          : null,
    });
  };

  return { switchToNewAiChat: switchToNewChatInInboxChannel };
};
