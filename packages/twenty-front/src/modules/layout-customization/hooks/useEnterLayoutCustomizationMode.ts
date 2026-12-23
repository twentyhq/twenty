import { t } from '@lingui/core/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconPencil } from 'twenty-ui/icon';

import { commandMenuItemsDraftState } from '@/command-menu-item/edit/states/commandMenuItemsDraftState';
import { commandMenuItemsSelector } from '@/command-menu-item/states/commandMenuItemsSelector';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { activeCustomizationPageLayoutIdsState } from '@/layout-customization/states/activeCustomizationPageLayoutIdsState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { currentNavigationMenuTabIdState } from '@/navigation-menu-item/common/states/currentNavigationMenuTabIdState';
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { filterWorkspaceNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterWorkspaceNavigationMenuItems';
import { recordIndexIdFromContextStoreComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexIdFromContextStoreComponentSelector';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useNavigateSidePanel } from '@/side-panel/hooks/useNavigateSidePanel';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { getOpenRecordIndexViewId } from '@/views/utils/getOpenRecordIndexViewId';
import { getViewFiltersAndSortsFromRecordIndex } from '@/views/utils/getViewFiltersAndSortsFromRecordIndex';
import { EMPTY_VIEW_LIST_DRAFT } from '@/views/view-draft/constants/EmptyViewListDraft';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { useToast } from 'twenty-ui/components/feedback';
import { useIsMobile } from 'twenty-ui/utilities';

import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useEnterLayoutCustomizationMode = () => {
  const store = useStore();
  const { navigateSidePanel } = useNavigateSidePanel();
  const { enqueueToast } = useToast();
  const hasLayoutsPermission = useHasPermissionFlag(PermissionFlagType.LAYOUTS);
  const isMobile = useIsMobile();
  const activeNavigationMenuTabId = useActiveNavigationMenuTab()?.id;

  const enterLayoutCustomizationMode = useCallback((): boolean => {
    if (!hasLayoutsPermission) {
      return false;
    }

    const isLayoutCustomizationModeAlreadyEnabled = store.get(
      isLayoutCustomizationModeEnabledState.atom,
    );

    if (isLayoutCustomizationModeAlreadyEnabled) {
      return true;
    }

    const dashboardPageLayoutIdInEditMode = store.get(
      currentPageLayoutIdState.atom,
    );

    if (isDefined(dashboardPageLayoutIdInEditMode)) {
      const isDashboardInEditMode = store.get(
        isDashboardInEditModeComponentState.atomFamily({
          instanceId: dashboardPageLayoutIdInEditMode,
        }),
      );

      if (isDashboardInEditMode) {
        enqueueToast({
          status: 'warning',
          children: t`Save or cancel dashboard changes before editing the layout.`,
        });

        return false;
      }
    }

    const prefetchNavigationMenuItems = store.get(
      navigationMenuItemsSelector.atom,
    );
    const workspaceNavigationMenuItems = filterWorkspaceNavigationMenuItems(
      prefetchNavigationMenuItems,
    );
    store.set(navigationMenuItemsDraftState.atom, workspaceNavigationMenuItems);

    const persistedCommandMenuItems = store.get(commandMenuItemsSelector.atom);
    store.set(commandMenuItemsDraftState.atom, persistedCommandMenuItems);

    store.set(activeCustomizationPageLayoutIdsState.atom, []);

    const openViewId = getOpenRecordIndexViewId(store);

    store.set(viewListDraftState.atom, {
      ...EMPTY_VIEW_LIST_DRAFT,
      initialViewId: store.get(
        contextStoreCurrentViewIdComponentState.atomFamily({
          instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
        }),
      ),
      initialFiltersAndSorts: isDefined(openViewId)
        ? getViewFiltersAndSortsFromRecordIndex({
            store,
            recordIndexId: store.get(
              recordIndexIdFromContextStoreComponentSelector.selectorFamily({
                instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
              }),
            ),
            viewId: openViewId,
          })
        : undefined,
    });

    if (isDefined(activeNavigationMenuTabId)) {
      store.set(
        currentNavigationMenuTabIdState.atom,
        activeNavigationMenuTabId,
      );
    }

    store.set(isLayoutCustomizationModeEnabledState.atom, true);

    if (!isMobile) {
      store.set(isNavigationDrawerExpandedState.atom, true);
    }

    const isSidePanelOpened = store.get(isSidePanelOpenedState.atom);
    const currentSidePanelPage = store.get(sidePanelPageInfoSelector.atom).page;

    if (
      isSidePanelOpened &&
      currentSidePanelPage === SidePanelPages.CommandMenuDisplay
    ) {
      navigateSidePanel({
        page: SidePanelPages.CommandMenuEdit,
        pageTitle: t`Edit actions`,
        pageIcon: IconPencil,
        resetNavigationStack: true,
      });
    }

    return true;
  }, [
    activeNavigationMenuTabId,
    enqueueToast,
    hasLayoutsPermission,
    isMobile,
    navigateSidePanel,
    store,
  ]);

  return { enterLayoutCustomizationMode };
};
