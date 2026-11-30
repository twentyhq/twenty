import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconArrowUpRight } from 'twenty-ui/icon';

import { useOpenSettingsPageFromNavigationMenu } from '@/navigation/hooks/useOpenSettingsPageFromNavigationMenu';

export const NavigationMenuSettingsSectionOpenButton = () => {
  const { t } = useLingui();
  const { openSettingsWithSettingsNavigation } =
    useOpenSettingsPageFromNavigationMenu();

  return (
    <LightIconButton
      emphasis="subtle"
      aria-label={t`Open settings`}
      onClick={() =>
        openSettingsWithSettingsNavigation(
          getSettingsPath(SettingsPath.ProfilePage),
        )
      }
    >
      <IconArrowUpRight />
    </LightIconButton>
  );
};
