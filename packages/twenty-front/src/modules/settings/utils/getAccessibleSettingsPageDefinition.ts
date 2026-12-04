import { isDefined } from 'twenty-shared/utils';

import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';

export const getAccessibleSettingsPageDefinition = ({
  pageDefinition,
  hasRequiredAccess,
}: {
  pageDefinition: SettingsPageDefinition;
  hasRequiredAccess: (tab: SettingsTabDefinition) => boolean;
}): SettingsPageDefinition =>
  isDefined(pageDefinition.tabs)
    ? {
        ...pageDefinition,
        tabs: Object.fromEntries(
          Object.entries(pageDefinition.tabs).filter(([, tab]) =>
            hasRequiredAccess(tab),
          ),
        ),
      }
    : pageDefinition;
