import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { useChangeView } from '@/views/hooks/useChangeView';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { useGetViewCapabilities } from '@/views/hooks/useGetViewCapabilities';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { useEnterLayoutCustomizationModeOnViews } from '@/views/view-settings/hooks/useEnterLayoutCustomizationModeOnViews';
import { viewSettingsRequestState } from '@/views/view-settings/states/viewSettingsRequestState';

export const useOpenViewSettings = () => {
  const store = useStore();
  const { currentView } = useGetCurrentViewOnly();
  const { changeView } = useChangeView();
  const { getViewCapabilities } = useGetViewCapabilities();
  const { enterLayoutCustomizationModeOnViews } =
    useEnterLayoutCustomizationModeOnViews();

  const openViewSettings = useCallback(
    async (viewId: string) => {
      const view = store.get(viewsSelector.atom).find(findById(viewId));

      if (!isDefined(view)) {
        return;
      }

      const { canEdit, editSurface } = getViewCapabilities(view);
      const shouldEnterLayoutCustomizationMode =
        canEdit && editSurface === 'layoutCustomization';
      const isInSplitView = isDefined(
        parseSplitViewPaneLocationsFromPath(window.location),
      );

      if (
        shouldEnterLayoutCustomizationMode &&
        !(await enterLayoutCustomizationModeOnViews(viewId))
      ) {
        return;
      }

      const isAlreadyOpen =
        viewId === currentView?.id ||
        (shouldEnterLayoutCustomizationMode && isInSplitView);

      if (!isAlreadyOpen) {
        changeView(viewId);
      }

      if (canEdit) {
        store.set(viewSettingsRequestState.atom, {
          viewId,
          shouldFocusName: false,
        });
      }
    },
    [
      changeView,
      currentView?.id,
      enterLayoutCustomizationModeOnViews,
      getViewCapabilities,
      store,
    ],
  );

  return { openViewSettings };
};
