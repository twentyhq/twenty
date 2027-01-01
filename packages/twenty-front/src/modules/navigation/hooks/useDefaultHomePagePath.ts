import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { currentUserState } from '@/auth/states/currentUserState';
import { useNavigationMenuItemsByFolder } from '@/navigation-menu-item/display/folder/hooks/useNavigationMenuItemsByFolder';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useSortedNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useSortedNavigationMenuItems';
import { getHomeNavigationMenuItemsInDisplayOrder } from '@/navigation-menu-item/display/utils/getHomeNavigationMenuItemsInDisplayOrder';
import { type ObjectPathInfo } from '@/navigation/types/ObjectPathInfo';
import { getFirstNavigationMenuItemLink } from '@/navigation/utils/getFirstNavigationMenuItemLink';
import { computeObjectViewTargetIds } from '@/views/utils/computeObjectViewTargetIds';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { filterReadableActiveObjectMetadataItems } from '@/object-metadata/utils/filterReadableActiveObjectMetadataItems';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { useIsMobile } from 'twenty-ui/utilities';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import isEmpty from 'lodash.isempty';
import { useCallback, useMemo } from 'react';
import { AppPath, FeatureFlagKey, SettingsPath } from 'twenty-shared/types';
import { getAppPath, getSettingsPath, isDefined } from 'twenty-shared/utils';

export const useDefaultHomePagePath = () => {
  const currentUser = useAtomStateValue(currentUserState);
  const isMobile = useIsMobile();
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const areObjectMetadataItemsLoaded = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'objectMetadataItems',
  );
  const areNavigationMenuItemsLoaded = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'navigationMenuItems',
  );

  const { activeObjectMetadataItems } = useFilteredObjectMetadataItems();
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const views = useAtomStateValue(viewsSelector);
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const { workspaceNavigationMenuItemsSorted } = useSortedNavigationMenuItems();
  const { workspaceNavigationMenuItemsByFolder } =
    useNavigationMenuItemsByFolder();

  const readableNonSystemObjectMetadataItems = useMemo(
    () =>
      filterReadableActiveObjectMetadataItems(
        activeObjectMetadataItems,
        objectPermissionsByObjectMetadataId,
      )
        .filter((item) => !item.isSystem)
        .sort((a, b) => a.nameSingular.localeCompare(b.nameSingular)),
    [activeObjectMetadataItems, objectPermissionsByObjectMetadataId],
  );

  const getTargetViewId = useCallback(
    (objectMetadataItemId: string | undefined | null) => {
      const { firstSelectableViewId, indexViewId } = computeObjectViewTargetIds(
        {
          views,
          objectMetadataId: objectMetadataItemId ?? undefined,
        },
      );

      return firstSelectableViewId ?? indexViewId;
    },
    [views],
  );

  const navigationMenuItemsInDisplayOrder = useMemo(
    () =>
      getHomeNavigationMenuItemsInDisplayOrder({
        workspaceNavigationMenuItems,
        workspaceNavigationMenuItemsSorted,
        workspaceNavigationMenuItemsByFolder,
        objectMetadataItems,
        views,
        objectPermissionsByObjectMetadataId,
      }),
    [
      workspaceNavigationMenuItems,
      workspaceNavigationMenuItemsSorted,
      workspaceNavigationMenuItemsByFolder,
      objectMetadataItems,
      objectPermissionsByObjectMetadataId,
      views,
    ],
  );

  const isAllViewsEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_ALL_VIEWS_ENABLED,
  );

  const firstNavigationMenuItemLink = useMemo(
    () =>
      getFirstNavigationMenuItemLink({
        navigationMenuItemsInDisplayOrder,
        objectMetadataItems,
        views,
        isAllViewsEnabled,
        objectPermissionsByObjectMetadataId,
      }),
    [
      isAllViewsEnabled,
      objectMetadataItems,
      objectPermissionsByObjectMetadataId,
      views,
      navigationMenuItemsInDisplayOrder,
    ],
  );

  const firstObjectPathInfo = useMemo<ObjectPathInfo | null>(() => {
    const [firstObjectMetadataItem] = readableNonSystemObjectMetadataItems;

    if (!isDefined(firstObjectMetadataItem)) {
      return null;
    }

    const viewId = getTargetViewId(firstObjectMetadataItem.id);

    return { objectMetadataItem: firstObjectMetadataItem, viewId };
  }, [getTargetViewId, readableNonSystemObjectMetadataItems]);

  const defaultHomePagePath = useMemo(() => {
    if (!isDefined(currentUser)) {
      return AppPath.SignInUp;
    }

    if (isMobile) {
      return AppPath.Home;
    }

    // Both stores are empty right after login; deciding now would pick a wrong fallback.
    if (!areObjectMetadataItemsLoaded || !areNavigationMenuItemsLoaded) {
      return AppPath.Index;
    }

    if (isEmpty(readableNonSystemObjectMetadataItems)) {
      return getSettingsPath(SettingsPath.ProfilePage);
    }

    if (isDefined(firstNavigationMenuItemLink)) {
      return firstNavigationMenuItemLink;
    }

    if (!isDefined(firstObjectPathInfo)) {
      return AppPath.NotFound;
    }

    return getAppPath(
      AppPath.RecordIndexPage,
      { objectNamePlural: firstObjectPathInfo.objectMetadataItem?.namePlural },
      isDefined(firstObjectPathInfo.viewId)
        ? { viewId: firstObjectPathInfo.viewId }
        : undefined,
    );
  }, [
    currentUser,
    isMobile,
    readableNonSystemObjectMetadataItems,
    areObjectMetadataItemsLoaded,
    areNavigationMenuItemsLoaded,
    firstNavigationMenuItemLink,
    firstObjectPathInfo,
  ]);

  return { defaultHomePagePath };
};
