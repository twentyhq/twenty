import { useStore } from 'jotai';
import { useCallback } from 'react';

import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useEnqueueViewSave } from '@/views/hooks/internal/useEnqueueViewSave';
import { usePerformViewGroupApiPersist } from '@/views/hooks/internal/usePerformViewGroupApiPersist';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useGetViewFromState } from '@/views/hooks/useGetViewFromState';
import { type View } from '@/views/types/View';
import { type ViewGroup } from '@/views/types/ViewGroup';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

const getViewGroupUpdateInputs = ({
  view,
  viewGroupsToSave,
}: {
  view: View;
  viewGroupsToSave: ViewGroup[];
}) =>
  viewGroupsToSave
    .map((viewGroupToSave) => {
      const existingViewGroup = view.viewGroups.find(
        (currentViewGroup) =>
          currentViewGroup.fieldValue === viewGroupToSave.fieldValue,
      );

      if (!isDefined(existingViewGroup)) {
        return undefined;
      }

      if (
        isDeeplyEqual(
          {
            position: existingViewGroup.position,
            isVisible: existingViewGroup.isVisible,
          },
          {
            position: viewGroupToSave.position,
            isVisible: viewGroupToSave.isVisible,
          },
        )
      ) {
        return undefined;
      }

      return {
        id: existingViewGroup.id,
        update: {
          isVisible: viewGroupToSave.isVisible,
          position: viewGroupToSave.position,
          fieldValue: viewGroupToSave.fieldValue,
        },
      };
    })
    .filter(isDefined);

export const useSaveCurrentViewGroups = () => {
  const { canPersistChanges } = useCanPersistViewChanges();
  const { performViewGroupApiUpdate } = usePerformViewGroupApiPersist();

  const { getViewFromState } = useGetViewFromState();

  const currentViewIdCallbackState = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );

  const store = useStore();
  const { enqueueViewSave } = useEnqueueViewSave();

  const enqueueViewGroupsSave = useCallback(
    async ({
      viewGroupsToSave,
      requiresMainGroupByField,
    }: {
      viewGroupsToSave: ViewGroup[];
      requiresMainGroupByField: boolean;
    }) => {
      if (!canPersistChanges) {
        return;
      }

      const currentViewId = store.get(currentViewIdCallbackState);

      if (!currentViewId) {
        return;
      }

      await enqueueViewSave({
        viewId: currentViewId,
        save: async () => {
          const view = getViewFromState(currentViewId);

          if (!isDefined(view)) {
            return;
          }

          if (
            requiresMainGroupByField &&
            !isDefined(view.mainGroupByFieldMetadataId)
          ) {
            throw new Error(
              doNotTranslate('mainGroupByFieldMetadataId is required'),
            );
          }

          await performViewGroupApiUpdate({
            inputs: getViewGroupUpdateInputs({ view, viewGroupsToSave }),
          });
        },
      });
    },
    [
      store,
      canPersistChanges,
      currentViewIdCallbackState,
      enqueueViewSave,
      getViewFromState,
      performViewGroupApiUpdate,
    ],
  );

  const saveViewGroup = useCallback(
    (viewGroupToSave: ViewGroup) =>
      enqueueViewGroupsSave({
        viewGroupsToSave: [viewGroupToSave],
        requiresMainGroupByField: false,
      }),
    [enqueueViewGroupsSave],
  );

  const saveViewGroups = useCallback(
    (viewGroupsToSave: ViewGroup[]) =>
      enqueueViewGroupsSave({
        viewGroupsToSave,
        requiresMainGroupByField: true,
      }),
    [enqueueViewGroupsSave],
  );

  return {
    saveViewGroup,
    saveViewGroups,
  };
};
