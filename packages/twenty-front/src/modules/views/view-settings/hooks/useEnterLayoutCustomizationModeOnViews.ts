import { useStore } from 'jotai';
import { useCallback } from 'react';
import { flushSync } from 'react-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { useEnterLayoutCustomizationMode } from '@/layout-customization/hooks/useEnterLayoutCustomizationMode';
import { LazyNavigationMenuItemDndKitProvider } from '@/navigation-menu-item/display/dnd/providers/LazyNavigationMenuItemDndKitProvider';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useNavigateOutsideSplitView } from '@/pane-page/hooks/useNavigateOutsideSplitView';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { recordIndexIdKeptOnRemountState } from '@/views/view-settings/states/recordIndexIdKeptOnRemountState';
import { splitViewExitState } from '@/views/view-settings/states/splitViewExitState';

export const useEnterLayoutCustomizationModeOnViews = () => {
  const store = useStore();
  const { objectNamePlural, recordIndexId } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();
  const currentViewId = currentView?.id;
  const navigateOutsideSplitView = useNavigateOutsideSplitView();
  const { enterLayoutCustomizationMode } = useEnterLayoutCustomizationMode();

  const enterLayoutCustomizationModeOnViews = useCallback(
    async (viewId = currentViewId) => {
      // The mode shows a single pane and keeps the record, so the list has to be alone first
      if (isDefined(parseSplitViewPaneLocationsFromPath(window.location))) {
        await new Promise<void>((resolve) => {
          store.set(splitViewExitState.atom, { onExit: resolve });
          navigateOutsideSplitView(
            getAppPath(
              AppPath.RecordIndexPage,
              { objectNamePlural },
              { viewId },
            ),
          );
        });
      }

      await LazyNavigationMenuItemDndKitProvider.preload();

      // The first entry remounts the page, which must keep its unsaved filters and sorts
      store.set(recordIndexIdKeptOnRemountState.atom, recordIndexId);
      const hasEntered = flushSync(() => enterLayoutCustomizationMode());
      store.set(recordIndexIdKeptOnRemountState.atom, null);

      return hasEntered;
    },
    [
      currentViewId,
      enterLayoutCustomizationMode,
      navigateOutsideSplitView,
      objectNamePlural,
      recordIndexId,
      store,
    ],
  );

  return { enterLayoutCustomizationModeOnViews };
};
