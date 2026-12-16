import { isDefined } from 'twenty-shared/utils';

import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { filterSettingsTabs } from '@/settings/utils/filterSettingsTabs';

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
    tabs: filterSettingsTabs({
      tabs: pageDefinition.tabs,
      isKept: ({ tabOrSection }) => hasRequiredAccess(tabOrSection),
    }),
  };
};
