import { isDefined } from 'twenty-shared/utils';

import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';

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

  const accessibleTabs = Object.entries(pageDefinition.tabs)
    .filter(([, tab]) => hasRequiredAccess(tab))
    .map(([tabId, tab]): [string, SettingsTabDefinition] => [
      tabId,
      {
        ...tab,
        sections: Object.fromEntries(
          Object.entries(tab.sections ?? {}).filter(([, section]) =>
            hasRequiredAccess(section),
          ),
        ),
      },
    ]);

  return { ...pageDefinition, tabs: Object.fromEntries(accessibleTabs) };
};
