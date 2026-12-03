import { isDefined } from 'twenty-shared/utils';

import { type SettingsNavigationSection } from '@/settings/hooks/useSettingsNavigationItems';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const getSettingsPageDefinitionsShownInSidebar = ({
  pageDefinitions,
  navigationSections,
}: {
  pageDefinitions: SettingsPageDefinition[];
  navigationSections: SettingsNavigationSection[];
}): SettingsPageDefinition[] => {
  const visiblePaths = new Set(
    navigationSections
      .flatMap(({ items }) => items)
      .filter((item) => item.isHidden !== true)
      .map(({ path }) => path)
      .filter(isDefined),
  );

  return pageDefinitions.filter(({ path }) => visiblePaths.has(path));
};
