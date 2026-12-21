import { t } from '@lingui/core/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';

import { useCreateViewFromCurrentView } from '@/views/hooks/useCreateViewFromCurrentView';
import { usePerformViewGroupApiPersist } from '@/views/hooks/internal/usePerformViewGroupApiPersist';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { computeViewGroupsToCreateAndUpdate } from '@/views/view-draft/utils/computeViewGroupsToCreateAndUpdate';
import { getNextViewPosition } from '@/views/view-settings/utils/getNextViewPosition';

export const useDuplicateView = ({
  changeView,
}: {
  changeView: (viewId: string) => void;
}) => {
  const store = useStore();
  const { createViewFromCurrentView } = useCreateViewFromCurrentView();
  const { performViewGroupApiCreate, performViewGroupApiUpdate } =
    usePerformViewGroupApiPersist();

  const duplicateView = useCallback(
    async (viewId: string) => {
      const view = store.get(viewsSelector.atom).find(findById(viewId));

      if (!isDefined(view)) {
        return;
      }

      const viewName = view.name;

      const createdViewId = await createViewFromCurrentView(
        {
          name: t`${viewName} copy`,
          icon: view.icon,
          type: view.type,
          calendarFieldMetadataId: view.calendarFieldMetadataId,
          calendarEndFieldMetadataId: view.calendarEndFieldMetadataId,
          isPrivate: true,
          position: getNextViewPosition(
            store.get(
              viewsFromObjectMetadataItemFamilySelector.selectorFamily({
                objectMetadataItemId: view.objectMetadataId,
              }),
            ),
          ),
        },
        true,
        { viewToCopy: view },
      );

      if (!isDefined(createdViewId)) {
        return;
      }

      const { viewGroupsToCreate, viewGroupsToUpdate } =
        computeViewGroupsToCreateAndUpdate({
          viewGroupsToSave: view.viewGroups,
          currentViewGroups:
            store.get(persistedViewsSelector.atom).find(findById(createdViewId))
              ?.viewGroups ?? [],
        });

      await performViewGroupApiUpdate({
        inputs: viewGroupsToUpdate.map(({ id, ...update }) => ({ id, update })),
      });
      await performViewGroupApiCreate({
        inputs: viewGroupsToCreate.map(
          ({ fieldValue, isVisible, position }) => ({
            fieldValue,
            isVisible,
            position,
            viewId: createdViewId,
          }),
        ),
      });

      changeView(createdViewId);
    },
    [
      changeView,
      createViewFromCurrentView,
      performViewGroupApiCreate,
      performViewGroupApiUpdate,
      store,
    ],
  );

  return { duplicateView };
};
