import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useIcons } from 'twenty-ui/icon/provider';

import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { SETTINGS_DATA_MODEL_PAGE } from '@/settings/data-model/constants/SettingsDataModelPage';
import { useSettingsNavigationItems } from '@/settings/hooks/useSettingsNavigationItems';
import { useSettingsRequiredAccess } from '@/settings/hooks/useSettingsRequiredAccess';
import { SETTINGS_SEARCH_MAX_COMMAND_MENU_RESULTS } from '@/settings/search/constants/SettingsSearchMaxCommandMenuResults';
import { SETTINGS_SEARCH_PAGE_DEFINITIONS } from '@/settings/search/constants/SettingsSearchPageDefinitions';
import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { buildSettingsObjectSearchEntries } from '@/settings/search/utils/buildSettingsObjectSearchEntries';
import { buildSettingsSearchEntries } from '@/settings/search/utils/buildSettingsSearchEntries';
import { getSettingsPageDefinitionsShownInSidebar } from '@/settings/search/utils/getSettingsPageDefinitionsShownInSidebar';
import { searchSettingsEntries } from '@/settings/search/utils/searchSettingsEntries';
import { getAccessibleSettingsPageDefinition } from '@/settings/utils/getAccessibleSettingsPageDefinition';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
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
  const { hasRequiredAccess } = useSettingsRequiredAccess();
  const { activeNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();
  const { getIcon } = useIcons();
  const isDDLLocked = useAtomStateValue(isDDLLockedState);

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
        getAccessibleSettingsPageDefinition({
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
          isDDLLocked,
          hasRequiredAccess,
          translate: (message) => t(message),
          getIcon,
        })
      : []),
  ].filter(({ link }) => !excludedLinks.includes(link));

  const entriesWithSearchableRoot = entries.map((entry) => ({
    ...entry,
    breadcrumb: [t`Settings`, ...entry.breadcrumb],
  }));

  return searchSettingsEntries({ entries: entriesWithSearchableRoot, search })
    .slice(0, SETTINGS_SEARCH_MAX_COMMAND_MENU_RESULTS)
    .map((entry) => ({ ...entry, breadcrumb: entry.breadcrumb.slice(1) }));
};
