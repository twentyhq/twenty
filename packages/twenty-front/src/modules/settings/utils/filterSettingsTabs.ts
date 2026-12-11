import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';

export const filterSettingsTabs = ({
  tabs,
  isKept,
}: {
  tabs: Record<string, SettingsTabDefinition>;
  isKept: ({
    id,
    tabOrSection,
  }: {
    id: string;
    tabOrSection: SettingsTabDefinition | SettingsSectionDefinition;
  }) => boolean;
}): Record<string, SettingsTabDefinition> =>
  Object.fromEntries(
    Object.entries(tabs)
      .filter(([tabId, tab]) => isKept({ id: tabId, tabOrSection: tab }))
      .map(([tabId, tab]) => [
        tabId,
        {
          ...tab,
          sections: Object.fromEntries(
            Object.entries(tab.sections ?? {}).filter(([sectionId, section]) =>
              isKept({ id: sectionId, tabOrSection: section }),
            ),
          ),
        },
      ]),
  );
