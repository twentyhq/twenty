import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useIcons } from 'twenty-ui/icon/provider';

import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { SETTINGS_DATA_MODEL_PAGE } from '@/settings/data-model/constants/SettingsDataModelPage';
import { useHasSettingsRequiredAccess } from '@/settings/hooks/useHasSettingsRequiredAccess';
import { useSettingsNavigationItems } from '@/settings/hooks/useSettingsNavigationItems';
import { SETTINGS_SEARCH_MAX_COMMAND_MENU_RESULTS } from '@/settings/search/constants/SettingsSearchMaxCommandMenuResults';
import { SETTINGS_SEARCH_PAGE_DEFINITIONS } from '@/settings/search/constants/SettingsSearchPageDefinitions';
import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { buildSettingsObjectSearchEntries } from '@/settings/search/utils/buildSettingsObjectSearchEntries';
import { buildSettingsSearchEntries } from '@/settings/search/utils/buildSettingsSearchEntries';
import { getSettingsPageDefinitionWithAccessibleTabs } from '@/settings/search/utils/getSettingsPageDefinitionWithAccessibleTabs';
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
  const hasRequiredAccess = useHasSettingsRequiredAccess();
  const { activeNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();
  const { getIcon } = useIcons();

  if (!isSettingsSearchEnabled || !isNonEmptyString(search.trim())) {
    return [];
  }

  const pageDefinitionsShownInSidebar =
    getSettingsPageDefinitionsShownInSidebar({
      pageDefinitions: SETTINGS_SEARCH_PAGE_DEFINITIONS,
      navigationSections,
    });

  const isDataModelShownInSidebar = pageDefinitionsShownInSidebar.some(
    ({ path }) => path === SETTINGS_DATA_MODEL_PAGE.path,
  );

  const entries = [
    ...buildSettingsSearchEntries({
      pageDefinitions: pageDefinitionsShownInSidebar.map((pageDefinition) =>
        getSettingsPageDefinitionWithAccessibleTabs({
          pageDefinition,
          hasRequiredAccess,
        }),
      ),
      translate: (message) => t(message),
    }),
    ...(isDataModelShownInSidebar
      ? buildSettingsObjectSearchEntries({
          objectMetadataItems: activeNonSystemObjectMetadataItems,
          dataModelPageLabel: t(SETTINGS_DATA_MODEL_PAGE.label),
          getIcon,
        })
      : []),
  ]
    .filter(({ link }) => !excludedLinks.includes(link))
    .map((entry) => ({
      ...entry,
      breadcrumb: [t`Settings`, ...entry.breadcrumb],
    }));

  return searchSettingsEntries({ entries, search }).slice(
    0,
    SETTINGS_SEARCH_MAX_COMMAND_MENU_RESULTS,
  );
};
