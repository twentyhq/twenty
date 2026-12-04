import { isDefined } from 'twenty-shared/utils';

import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';

export const getSettingsPageDefinitionWithAccessibleTabs = ({
  pageDefinition,
  hasRequiredAccess,
}: {
  pageDefinition: SettingsPageDefinition;
  hasRequiredAccess: (
    tab: Pick<SettingsTabDefinition, 'requiredAccess'>,
  ) => boolean;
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
