import { useLingui } from '@lingui/react/macro';
import { useIcons } from 'twenty-ui/icon/provider';

import { getNavigationMenuTabDisplayKeys } from '@/navigation-menu-item/common/utils/getNavigationMenuTabDisplayKeys';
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

  return (
    tab: Pick<NavigationMenuItem, 'name' | 'icon'> &
      Partial<Pick<NavigationMenuItem, 'universalIdentifier'>>,
  ) => {
    const { name, iconKey } = getNavigationMenuTabDisplayKeys({
      tab,
      isAiChatInboxEnabled,
      aiTabLabel: t`AI`,
    });

    return {
      label: getNavigationMenuTabLabel({ name, fallbackLabel: t`Tab` }),
      Icon: getIcon(iconKey),
    };
  };
};
