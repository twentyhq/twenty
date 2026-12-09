import { isDefined } from 'twenty-shared/utils';

import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { getAccessibleSettingsTabs } from '@/settings/utils/getAccessibleSettingsTabs';

export const getAccessibleSettingsPageDefinition = ({
  pageDefinition,
  hasRequiredAccess,
}: {
  pageDefinition: SettingsPageDefinition;
  hasRequiredAccess: (
    tabOrSection: SettingsTabDefinition | SettingsSectionDefinition,
  ) => boolean;
}): SettingsPageDefinition => {
  if (!isDefined(pageDefinition.tabs)) {
    return pageDefinition;
  }

  return {
    ...pageDefinition,
    tabs: getAccessibleSettingsTabs({
      tabs: pageDefinition.tabs,
      hasRequiredAccess,
    }),
  };
};
