import { isNonEmptyString } from '@sniptt/guards';
import { AppPath } from 'twenty-shared/types';

import {
  type SettingsNavigationItem,
  type SettingsNavigationSection,
} from '@/settings/hooks/useSettingsNavigationItems';

export const getSettingsNavigationItemForPath = ({
  path,
  settingsNavigationSections,
}: {
  path: string;
  settingsNavigationSections: SettingsNavigationSection[];
}): SettingsNavigationItem | undefined => {
  const [settingsSubPath] = path
    .replace(`/${AppPath.Settings}/`, '')
    .split(/[?#]/);

  const isPathUnderItem = (item: SettingsNavigationItem) =>
    isNonEmptyString(item.path) &&
    (settingsSubPath === item.path ||
      settingsSubPath.startsWith(`${item.path}/`));

  return settingsNavigationSections
    .flatMap((section) =>
      section.items.flatMap((item) => [item, ...(item.subItems ?? [])]),
    )
    .filter(isPathUnderItem)
    .sort(
      (first, second) => (second.path?.length ?? 0) - (first.path?.length ?? 0),
    )
    .at(0);
};
