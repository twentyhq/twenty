import { useMemo } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { AppPath, NavigationMenuItemType } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { mainPanePageInstanceIdSelector } from '@/pane-page/states/selectors/mainPanePageInstanceIdSelector';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { lastClickedNavigationMenuItemIdState } from '@/navigation-menu-item/common/states/lastClickedNavigationMenuItemIdState';
import { isAutomationNavigationMenuItemType } from '@/navigation-menu-item/common/utils/isAutomationNavigationMenuItemType';
import { getAutomationNavigationMenuItemComputedLink } from '@/navigation-menu-item/display/automation/utils/getAutomationNavigationMenuItemComputedLink';
import { getLinkNavigationMenuItemComputedLink } from '@/navigation-menu-item/common/utils/getLinkNavigationMenuItemComputedLink';
import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { isLinkNavigationMenuItemActive } from '@/navigation-menu-item/display/link/utils/isLinkNavigationMenuItemActive';
import { isNativePageNavigationMenuItemActive } from '@/navigation-menu-item/display/native-page/utils/isNativePageNavigationMenuItemActive';
import { getObjectMetadataForNavigationMenuItem } from '@/navigation-menu-item/display/object/utils/getObjectMetadataForNavigationMenuItem';
import { getNavigationMenuItemComputedLink } from '@/navigation-menu-item/display/utils/getNavigationMenuItemComputedLink';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { lastVisitedViewPerObjectMetadataItemState } from '@/navigation/states/lastVisitedViewPerObjectMetadataItemState';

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
  const {
    objectNamePlural: currentObjectNamePlural,
    objectNameSingular: currentObjectNameSingular,
  } = useParams();

  const currentPath = location.pathname;
  const currentSearch = location.search;
  const currentPathWithSearch = location.pathname + location.search;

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

  const mainPanePageInstanceId = useAtomStateValue(
    mainPanePageInstanceIdSelector,
  );

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
    mainPanePageInstanceId,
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
    ]);

  return { activeNavigationMenuItemIds, objectMetadataIdForOpenedSection };
};
