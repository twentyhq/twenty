import { SettingsPath } from 'twenty-shared/types';

import { SETTINGS_APPLICATIONS_TABS } from '@/settings/applications/constants/SettingsApplicationsTabs';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

export const useNavigateToMcpServersList = () => {
  const navigateSettings = useNavigateSettings();

  const navigateToMcpServersList = () =>
    navigateSettings(
      SettingsPath.Applications,
      undefined,
      undefined,
      undefined,
      SETTINGS_APPLICATIONS_TABS.TABS_IDS.INSTALLED,
    );

  return { navigateToMcpServersList };
};
