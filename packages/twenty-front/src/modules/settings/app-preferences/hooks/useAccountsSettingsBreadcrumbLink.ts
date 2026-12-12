import { SETTINGS_APP_PREFERENCES_PAGE } from '@/settings/app-preferences/constants/SettingsAppPreferencesPage';
import { type BreadcrumbProps } from '@/ui/navigation/bread-crumb/types/BreadcrumbProps';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';

type AccountsSettingsBreadcrumbLink = BreadcrumbProps['links'][number];

export const useAccountsSettingsBreadcrumbLink =
  (): AccountsSettingsBreadcrumbLink => {
    const { t } = useLingui();

    return {
      children: t(SETTINGS_APP_PREFERENCES_PAGE.label),
      href: getSettingsPath(SettingsPath.AppPreferences),
    };
  };
