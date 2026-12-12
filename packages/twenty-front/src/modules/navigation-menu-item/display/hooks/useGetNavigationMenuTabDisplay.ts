import { useLingui } from '@lingui/react/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';

import { getNavigationMenuTabDisplayKeys } from '@/navigation-menu-item/common/utils/getNavigationMenuTabDisplayKeys';
import { useGetIsAiChatNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useGetIsAiChatNavigationMenuTab';
import { getNavigationMenuTabLabel } from '@/navigation-menu-item/common/utils/getNavigationMenuTabLabel';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  FeatureFlagKey,
  type NavigationMenuItem,
} from '~/generated-metadata/graphql';

export const useGetNavigationMenuTabDisplay = () => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const isAiChatNavigationMenuTab = useGetIsAiChatNavigationMenuTab();

  return (
    tab: Pick<NavigationMenuItem, 'name' | 'icon'> &
      Partial<Pick<NavigationMenuItem, 'id'>>,
  ) => {
    const { name, iconKey } = getNavigationMenuTabDisplayKeys({
      tab,
      isAiChatTab: isDefined(tab.id) && isAiChatNavigationMenuTab(tab.id),
      isAiChatInboxEnabled,
      aiTabLabel: t`AI`,
      chatsTabDefaultNames: [
        doNotTranslate('Chats'),
        t({ message: 'Chats', context: 'navigationMenuItem.name' }),
      ],
    });

    return {
      name,
      iconKey,
      label: getNavigationMenuTabLabel({ name, fallbackLabel: t`Tab` }),
      Icon: getIcon(iconKey),
    };
  };
};
