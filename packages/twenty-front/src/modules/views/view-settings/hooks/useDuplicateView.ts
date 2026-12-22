import { t } from '@lingui/core/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

import { useCreateViewFromCurrentView } from '@/views/hooks/useCreateViewFromCurrentView';
import { usePerformViewGroupApiPersist } from '@/views/hooks/internal/usePerformViewGroupApiPersist';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { computeViewGroupsToCreateAndUpdate } from '@/views/view-draft/utils/computeViewGroupsToCreateAndUpdate';
import { useDestroyIncompleteView } from '@/views/view-settings/hooks/useDestroyIncompleteView';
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
  const { destroyIncompleteView } = useDestroyIncompleteView();

  const duplicateView = useCallback(
    async (viewId: string) => {
      const view = store.get(viewsSelector.atom).find(findById(viewId));

      if (!isDefined(view)) {
        return;
      }

      const viewName = view.name;
      const copyViewId = v7();

      const createdViewId = await createViewFromCurrentView(
        {
          id: copyViewId,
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
        await destroyIncompleteView(copyViewId);

        return;
      }

      const { viewGroupsToCreate, viewGroupsToUpdate } =
        computeViewGroupsToCreateAndUpdate({
          viewGroupsToSave: view.viewGroups,
          currentViewGroups:
            store.get(persistedViewsSelector.atom).find(findById(createdViewId))
              ?.viewGroups ?? [],
        });

      const { status: updateStatus } = await performViewGroupApiUpdate({
        inputs: viewGroupsToUpdate.map(({ id, ...update }) => ({ id, update })),
      });

      if (updateStatus === 'failed') {
        await destroyIncompleteView(createdViewId);

        return;
      }

      const { status: createStatus } = await performViewGroupApiCreate({
        inputs: viewGroupsToCreate.map(
          ({ fieldValue, isVisible, position }) => ({
            fieldValue,
            isVisible,
            position,
            viewId: createdViewId,
          }),
        ),
      });

      if (createStatus === 'failed') {
        await destroyIncompleteView(createdViewId);

        return;
      }

      changeView(createdViewId);
    },
    [
      changeView,
      createViewFromCurrentView,
      destroyIncompleteView,
      performViewGroupApiCreate,
      performViewGroupApiUpdate,
      store,
    ],
  );

  return { duplicateView };
};
