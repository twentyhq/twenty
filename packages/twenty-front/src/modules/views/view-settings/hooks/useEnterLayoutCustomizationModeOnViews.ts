import { useStore } from 'jotai';
import { useCallback } from 'react';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { useEnterLayoutCustomizationMode } from '@/layout-customization/hooks/useEnterLayoutCustomizationMode';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useNavigateOutsideSplitView } from '@/pane-page/hooks/useNavigateOutsideSplitView';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { getViewFiltersAndSortsFromRecordIndex } from '@/views/utils/getViewFiltersAndSortsFromRecordIndex';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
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
      if (!isDefined(parseSplitViewPaneLocationsFromPath(window.location))) {
        return enterLayoutCustomizationMode();
      }

      const initialFiltersAndSorts =
        isDefined(viewId) && viewId === currentViewId
          ? getViewFiltersAndSortsFromRecordIndex({
              store,
              recordIndexId,
              viewId,
            })
          : undefined;

      // The mode shows a single pane and keeps the record, so the list has to be alone first
      await new Promise<void>((resolve) => {
        store.set(splitViewExitState.atom, { onExit: resolve });
        navigateOutsideSplitView(
          getAppPath(AppPath.RecordIndexPage, { objectNamePlural }, { viewId }),
        );
      });

      const isEntered = enterLayoutCustomizationMode();

      if (isEntered && isDefined(initialFiltersAndSorts)) {
        store.set(viewListDraftState.atom, (viewListDraft) => ({
          ...viewListDraft,
          initialFiltersAndSorts,
        }));
      }

      return isEntered;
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
