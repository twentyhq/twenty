import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { billingState } from '@/client-config/states/billingState';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { getSettingsSearchDestinations } from '@/settings/search/utils/getSettingsSearchDestinations';
import { searchSettingsDestinations } from '@/settings/search/utils/searchSettingsDestinations';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useWorkspaceFeatureFlagsMap } from '@/workspace/hooks/useWorkspaceFeatureFlagsMap';
import { useLingui } from '@lingui/react/macro';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

const MAX_SETTINGS_SEARCH_RESULTS = 6;

export const useSettingsSearchResults = ({
  search,
  excludedPaths,
  boostedObjectNamePlural,
}: {
  search: string;
  excludedPaths: string[];
  boostedObjectNamePlural?: string;
}) => {
  const { i18n } = useLingui();
  const routeObjects = useWorkspaceRouteObjects();
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
  const featureFlagsMap = useWorkspaceFeatureFlagsMap();
  const isBillingEnabled =
    useAtomStateValue(billingState)?.isBillingEnabled ?? false;
  const { activeNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();

  const destinations = useMemo(
    () =>
      getSettingsSearchDestinations({
        routeObjects,
        availability: {
          permissionFlagMap,
          featureFlagsMap,
          isBillingEnabled,
          objectMetadataItems: activeNonSystemObjectMetadataItems,
        },
        i18n,
      }),
    [
      routeObjects,
      permissionFlagMap,
      featureFlagsMap,
      isBillingEnabled,
      activeNonSystemObjectMetadataItems,
      i18n,
      i18n.locale,
    ],
  );

  return searchSettingsDestinations({
    destinations: destinations.filter(
      (destination) =>
        !excludedPaths.includes(destination.path) &&
        !(
          isDefined(destination.pathWithoutDefaultTab) &&
          excludedPaths.includes(destination.pathWithoutDefaultTab)
        ),
    ),
    search,
    boostedObjectNamePlural,
  }).slice(0, MAX_SETTINGS_SEARCH_RESULTS);
};
