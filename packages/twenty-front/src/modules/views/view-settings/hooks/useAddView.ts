import { useStore } from 'jotai';
import { useCallback } from 'react';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { useNavigateOutsideSplitView } from '@/pane-page/hooks/useNavigateOutsideSplitView';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useChangeView } from '@/views/hooks/useChangeView';
import { useCreateViewFromCurrentView } from '@/views/hooks/useCreateViewFromCurrentView';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { ViewType, viewTypeIconKeyMapping } from '@/views/types/ViewType';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { useDestroyIncompleteView } from '@/views/view-settings/hooks/useDestroyIncompleteView';
import { useEnterLayoutCustomizationModeOnViews } from '@/views/view-settings/hooks/useEnterLayoutCustomizationModeOnViews';
import { viewSettingsRequestState } from '@/views/view-settings/states/viewSettingsRequestState';
import { getNextViewPosition } from '@/views/view-settings/utils/getNextViewPosition';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useAddView = () => {
  const store = useStore();
  const { objectMetadataItem, objectNamePlural } =
    useRecordIndexContextOrThrow();
  const hasViewsPermission = useHasPermissionFlag(PermissionFlagType.VIEWS);
  const hasLayoutsPermission = useHasPermissionFlag(PermissionFlagType.LAYOUTS);
  const { createViewFromCurrentView } = useCreateViewFromCurrentView();
  const { destroyIncompleteView } = useDestroyIncompleteView();
  const { changeView } = useChangeView();
  const navigateOutsideSplitView = useNavigateOutsideSplitView();
  const { enterLayoutCustomizationModeOnViews } =
    useEnterLayoutCustomizationModeOnViews();

  const addView = useCallback(
    async (name: string) => {
      const isEditedInLayoutCustomization =
        hasViewsPermission && hasLayoutsPermission;
      const isInSplitView = isDefined(
        parseSplitViewPaneLocationsFromPath(window.location),
      );

      if (
        isEditedInLayoutCustomization &&
        !(await enterLayoutCustomizationModeOnViews())
      ) {
        return;
      }

      const viewId = v7();
      const createdViewId = await createViewFromCurrentView(
        {
          id: viewId,
          name,
          icon: viewTypeIconKeyMapping(ViewType.TABLE),
          type: ViewType.TABLE,
          mainGroupByFieldMetadataId: null,
          isPrivate: !hasViewsPermission,
          position: getNextViewPosition(
            store.get(
              viewsFromObjectMetadataItemFamilySelector.selectorFamily({
                objectMetadataItemId: objectMetadataItem.id,
              }),
            ),
          ),
        },
        false,
        { shouldStartEmpty: true },
      );

      if (!isDefined(createdViewId)) {
        await destroyIncompleteView(viewId);

        return;
      }

      if (isEditedInLayoutCustomization) {
        store.set(viewListDraftState.atom, (viewListDraft) => ({
          ...viewListDraft,
          createdViewIds: [...viewListDraft.createdViewIds, createdViewId],
        }));
      }

      if (isEditedInLayoutCustomization && isInSplitView) {
        navigateOutsideSplitView(
          getAppPath(
            AppPath.RecordIndexPage,
            { objectNamePlural },
            { viewId: createdViewId },
          ),
        );
      } else {
        changeView(createdViewId);
      }

      store.set(viewSettingsRequestState.atom, {
        viewId: createdViewId,
        shouldFocusName: true,
      });
    },
    [
      changeView,
      createViewFromCurrentView,
      destroyIncompleteView,
      enterLayoutCustomizationModeOnViews,
      hasLayoutsPermission,
      hasViewsPermission,
      navigateOutsideSplitView,
      objectMetadataItem.id,
      objectNamePlural,
      store,
    ],
  );

  return { addView };
};
