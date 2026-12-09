import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';

export const getAccessibleSettingsTabs = ({
  tabs,
  hasRequiredAccess,
}: {
  tabs: Record<string, SettingsTabDefinition>;
  hasRequiredAccess: (
    tabOrSection: SettingsTabDefinition | SettingsSectionDefinition,
  ) => boolean;
}): Record<string, SettingsTabDefinition> =>
  Object.fromEntries(
    Object.entries(tabs)
      .filter(([, tab]) => hasRequiredAccess(tab))
      .map(([tabId, tab]) => [
        tabId,
        {
          ...tab,
          sections: Object.fromEntries(
            Object.entries(tab.sections ?? {}).filter(([, section]) =>
              hasRequiredAccess(section),
            ),
          ),
        },
      ]),
  );
