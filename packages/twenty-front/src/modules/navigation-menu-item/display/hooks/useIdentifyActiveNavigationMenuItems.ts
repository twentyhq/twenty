import { useMemo } from 'react';
import { matchRoutes, useLocation } from 'react-router-dom';
import {
  AppPath,
  FeatureFlagKey,
  NavigationMenuItemType,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { lastClickedNavigationMenuItemIdState } from '@/navigation-menu-item/common/states/lastClickedNavigationMenuItemIdState';
import { isAutomationNavigationMenuItemType } from '@/navigation-menu-item/common/utils/isAutomationNavigationMenuItemType';
import { getAutomationNavigationMenuItemComputedLink } from '@/navigation-menu-item/display/automation/utils/getAutomationNavigationMenuItemComputedLink';
import { getLinkNavigationMenuItemComputedLink } from '@/navigation-menu-item/common/utils/getLinkNavigationMenuItemComputedLink';
import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { isLinkNavigationMenuItemActive } from '@/navigation-menu-item/display/link/utils/isLinkNavigationMenuItemActive';
import { isNativePageNavigationMenuItemActive } from '@/navigation-menu-item/display/native-page/utils/isNativePageNavigationMenuItemActive';
import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { getObjectMetadataForNavigationMenuItem } from '@/navigation-menu-item/display/object/utils/getObjectMetadataForNavigationMenuItem';
import { getNavigationMenuItemComputedLink } from '@/navigation-menu-item/display/utils/getNavigationMenuItemComputedLink';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { SINGLE_VIEW_SEARCH_PARAMETER } from '@/views/single-view/constants/SingleViewSearchParameter';
import { useIsAllViewsEnabled } from '@/views/all-views/hooks/useIsAllViewsEnabled';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { lastVisitedViewPerObjectMetadataItemState } from '@/navigation/states/lastVisitedViewPerObjectMetadataItemState';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';

export const useIdentifyActiveNavigationMenuItems = (): {
  activeNavigationMenuItemIds: string[];
  objectMetadataIdForOpenedSection: string | null;
} => {
  const navigationMenuItems = useAtomStateValue(navigationMenuItemsSelector);
  const lastClickedNavigationMenuItemId = useAtomStateValue(
    lastClickedNavigationMenuItemIdState,
  );
  const views = useAtomStateValue(viewsSelector);
  const lastVisitedViewPerObjectMetadataItem = useAtomStateValue(
    lastVisitedViewPerObjectMetadataItemState,
  );
  const { activeObjectMetadataItems, objectMetadataItems } =
    useFilteredObjectMetadataItems();

  const location = useLocation();
  const focusedPanePosition = useAtomStateValue(focusedPanePositionState);
  const focusedPaneLocation = getPaneLocation({
    location,
    panePosition: focusedPanePosition,
  });
  const routeObjects = useWorkspaceRouteObjects();
  const {
    objectNamePlural: currentObjectNamePlural,
    objectNameSingular: currentObjectNameSingular,
  } = matchRoutes(routeObjects, focusedPaneLocation)?.at(-1)?.params ?? {};

  const currentPath = focusedPaneLocation.pathname;
  const currentSearch = focusedPaneLocation.search;
  const currentPathWithSearch = currentPath + currentSearch;

  const currentObjectMetadataItem = activeObjectMetadataItems.find(
    (item) =>
      item.namePlural === currentObjectNamePlural ||
      item.nameSingular === currentObjectNameSingular,
  );

  const isOnRecordShowPage =
    isDefined(currentObjectMetadataItem) &&
    currentPath.includes(
      getAppPath(AppPath.RecordShowPage, {
        objectNameSingular: currentObjectMetadataItem.nameSingular,
        objectRecordId: '',
      }) + '/',
    );

  const isAllViewsEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_ALL_VIEWS_ENABLED,
  );
  const isAllViewsEnabledOnCurrentObject = useIsAllViewsEnabled(
    currentObjectMetadataItem?.nameSingular,
  );
  const shouldHighlightViews =
    !isAllViewsEnabledOnCurrentObject ||
    new URLSearchParams(currentSearch).get(SINGLE_VIEW_SEARCH_PARAMETER) ===
      'true';

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );

  const { activeNavigationMenuItemIds, objectMetadataIdForOpenedSection } =
    useMemo(() => {
      if (isDefined(lastClickedNavigationMenuItemId)) {
        const lastClickedItem = navigationMenuItems.find(
          (item) => item.id === lastClickedNavigationMenuItemId,
        );

        if (isDefined(lastClickedItem)) {
          const lastClickedNavigationMenuItemLink =
            getNavigationMenuItemComputedLink({
              item: lastClickedItem,
              objectMetadataItems,
              views,
              isAllViewsEnabled,
              lastVisitedViewPerObjectMetadataItem,
            });
          const lastClickedObjectMetadataId =
            getObjectMetadataForNavigationMenuItem(
              lastClickedItem,
              objectMetadataItems,
              views,
            )?.id;

          const pathMatches =
            currentPathWithSearch === lastClickedNavigationMenuItemLink;
          const objectMatchesOnShowPage =
            isOnRecordShowPage &&
            isDefined(lastClickedObjectMetadataId) &&
            lastClickedObjectMetadataId === currentObjectMetadataItem?.id;

          const isLastClickedNavigationMenuItemRelevant =
            pathMatches || objectMatchesOnShowPage;
          if (isLastClickedNavigationMenuItemRelevant) {
            return {
              activeNavigationMenuItemIds: [lastClickedItem.id],
              objectMetadataIdForOpenedSection: null,
            };
          }
        }
      }

      const matchingPathNavigationMenuItemIds = navigationMenuItems
        .filter(
          (item) =>
            (item.type === NavigationMenuItemType.LINK &&
              isLinkNavigationMenuItemActive({
                computedLink: getLinkNavigationMenuItemComputedLink(item),
                location: { pathname: currentPath, search: currentSearch },
              })) ||
            (isAutomationNavigationMenuItemType(item.type) &&
              getAutomationNavigationMenuItemComputedLink(item) ===
                currentPath),
        )
        .map((item) => item.id);

      const matchingNativePageNavigationMenuItemIds = navigationMenuItems
        .filter(
          (item) =>
            item.type === NavigationMenuItemType.NATIVE_PAGE &&
            isNativePageNavigationMenuItemActive({
              item,
              pathname: currentPath,
            }),
        )
        .map((item) => item.id);

      // Native pages don't reset the context store's view id, so a view match would win on them.
      if (matchingNativePageNavigationMenuItemIds.length > 0) {
        return {
          activeNavigationMenuItemIds: [
            ...matchingNativePageNavigationMenuItemIds,
            ...matchingPathNavigationMenuItemIds,
          ],
          objectMetadataIdForOpenedSection: null,
        };
      }

      if (isOnRecordShowPage) {
        const matchingRecordNavigationMenuItemIds = navigationMenuItems
          .filter((item) => {
            if (item.type !== NavigationMenuItemType.RECORD) {
              return false;
            }
            const link = getNavigationMenuItemComputedLink({
              item,
              objectMetadataItems,
              views,
              isAllViewsEnabled,
              lastVisitedViewPerObjectMetadataItem,
            });
            return link === currentPath;
          })
          .map((item) => item.id);

        const matchingObjectNavigationMenuItemIds = navigationMenuItems
          .filter((item) => {
            if (item.type !== NavigationMenuItemType.OBJECT) {
              return false;
            }
            const itemObjectMetadataId = getObjectMetadataForNavigationMenuItem(
              item,
              objectMetadataItems,
              views,
            )?.id;
            return itemObjectMetadataId === currentObjectMetadataItem?.id;
          })
          .map((item) => item.id);

        const activeNavigationMenuItemIds = [
          ...matchingRecordNavigationMenuItemIds,
          ...matchingPathNavigationMenuItemIds,
          ...matchingObjectNavigationMenuItemIds,
        ];

        return {
          activeNavigationMenuItemIds,
          objectMetadataIdForOpenedSection:
            activeNavigationMenuItemIds.length === 0
              ? currentObjectMetadataItem?.id
              : null,
        };
      }

      const matchingViewNavigationMenuItemIds = navigationMenuItems
        .filter(
          (item) =>
            item.type === NavigationMenuItemType.VIEW &&
            shouldHighlightViews &&
            isDefined(contextStoreCurrentViewId) &&
            item.viewId === contextStoreCurrentViewId,
        )
        .map((item) => item.id);

      if (matchingViewNavigationMenuItemIds.length > 0) {
        return {
          activeNavigationMenuItemIds: matchingViewNavigationMenuItemIds,
          objectMetadataIdForOpenedSection: null,
        };
      }

      if (matchingPathNavigationMenuItemIds.length > 0) {
        return {
          activeNavigationMenuItemIds: matchingPathNavigationMenuItemIds,
          objectMetadataIdForOpenedSection: null,
        };
      }

      const matchingObjectNavigationMenuItemIds = navigationMenuItems
        .filter(
          (item) =>
            item.type === NavigationMenuItemType.OBJECT &&
            item.targetObjectMetadataId === currentObjectMetadataItem?.id,
        )
        .map((item) => item.id);

      return {
        activeNavigationMenuItemIds: matchingObjectNavigationMenuItemIds,
        objectMetadataIdForOpenedSection:
          matchingObjectNavigationMenuItemIds.length === 0 &&
          isDefined(currentObjectMetadataItem)
            ? currentObjectMetadataItem.id
            : null,
      };
    }, [
      navigationMenuItems,
      lastClickedNavigationMenuItemId,
      objectMetadataItems,
      views,
      lastVisitedViewPerObjectMetadataItem,
      currentPathWithSearch,
      currentPath,
      currentSearch,
      currentObjectMetadataItem,
      isOnRecordShowPage,
      contextStoreCurrentViewId,
      isAllViewsEnabled,
      shouldHighlightViews,
    ]);

  const { isBuiltInSectionAvailable } =
    useNavigationMenuBuiltInSectionAvailability();

  const isCurrentObjectRepresentedByInbox =
    currentObjectMetadataItem?.nameSingular ===
      StandardObjectNameSingular.InboxThread &&
    isBuiltInSectionAvailable('aiChatInbox') &&
    navigationMenuItems.some(
      ({ builtInSectionKey }) => builtInSectionKey === 'aiChatInbox',
    );

  return {
    activeNavigationMenuItemIds,
    objectMetadataIdForOpenedSection: isCurrentObjectRepresentedByInbox
      ? null
      : objectMetadataIdForOpenedSection,
  };
};
