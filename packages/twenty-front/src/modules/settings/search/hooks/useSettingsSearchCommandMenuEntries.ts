import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';

import { removeCommandMenuSectionHeadingPrefix } from '@/command-menu-item/utils/removeCommandMenuSectionHeadingPrefix';
import { useSettingsNavigationItems } from '@/settings/hooks/useSettingsNavigationItems';
import { SETTINGS_SEARCH_MAX_COMMAND_MENU_RESULTS } from '@/settings/search/constants/SettingsSearchMaxCommandMenuResults';
import { SETTINGS_SEARCH_PAGE_DEFINITIONS } from '@/settings/search/constants/SettingsSearchPageDefinitions';
import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { buildSettingsSearchEntries } from '@/settings/search/utils/buildSettingsSearchEntries';
import { getSettingsPageDefinitionsShownInSidebar } from '@/settings/search/utils/getSettingsPageDefinitionsShownInSidebar';
import { searchSettingsEntries } from '@/settings/search/utils/searchSettingsEntries';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useSettingsSearchCommandMenuEntries = ({
  search,
  excludedLinks,
}: {
  search: string;
  excludedLinks: string[];
}): SettingsSearchEntry[] => {
  const { t } = useLingui();
  const isSettingsSearchEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_SETTINGS_SEARCH_ENABLED,
  );
  const navigationSections = useSettingsNavigationItems();

  if (!isSettingsSearchEnabled || !isNonEmptyString(search.trim())) {
    return [];
  }

  const entries = buildSettingsSearchEntries({
    pageDefinitions: getSettingsPageDefinitionsShownInSidebar({
      pageDefinitions: SETTINGS_SEARCH_PAGE_DEFINITIONS,
      navigationSections,
    }),
    translate: (message) => t(message),
  })
    .filter(({ link }) => !excludedLinks.includes(link))
    .map((entry) => ({
      ...entry,
      breadcrumb: [t`Settings`, ...entry.breadcrumb],
    }));

  return searchSettingsEntries({
    entries,
    search: removeCommandMenuSectionHeadingPrefix({
      label: search.trim(),
      sectionHeading: t`Go to`,
    }),
  }).slice(0, SETTINGS_SEARCH_MAX_COMMAND_MENU_RESULTS);
};
