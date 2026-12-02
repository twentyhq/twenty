import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useSetRecordGroups } from '@/object-record/record-group/hooks/useSetRecordGroups';
import { useAvailableComponentInstanceId } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceId';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { usePerformViewGroupApiPersist } from '@/views/hooks/internal/usePerformViewGroupApiPersist';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useGetViewFromState } from '@/views/hooks/useGetViewFromState';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { type ViewGroup } from '@/views/types/ViewGroup';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const useAddRecordGroup = () => {
  const { canPersistChanges } = useCanPersistViewChanges();
  const { performViewGroupApiCreate } = usePerformViewGroupApiPersist();
  const { getViewFromState } = useGetViewFromState();
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const { setRecordGroupsFromViewGroups } = useSetRecordGroups();
  const viewInstanceId = useAvailableComponentInstanceId(
    ViewComponentInstanceContext,
  );

  const currentViewIdCallbackState = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );

  const store = useStore();

  const addRecordGroup = async (recordId: string) => {
    if (!canPersistChanges) {
      return;
    }

    const currentViewId = store.get(currentViewIdCallbackState);

    if (!currentViewId) {
      return;
    }

    const view = getViewFromState(currentViewId);

    if (!isDefined(view) || !isDefined(view.mainGroupByFieldMetadataId)) {
      return;
    }

    const recordAlreadyHasGroup = view.viewGroups.some(
      (viewGroup) => viewGroup.fieldValue === recordId,
    );

    if (recordAlreadyHasGroup) {
      return;
    }

    const maxPosition = view.viewGroups.reduce(
      (max, viewGroup) => Math.max(max, viewGroup.position),
      -1,
    );

    const newViewGroup: ViewGroup = {
      id: v4(),
      fieldValue: recordId,
      isVisible: true,
      position: maxPosition + 1,
    };

    const result = await performViewGroupApiCreate({
      inputs: [
        {
          id: newViewGroup.id,
          viewId: currentViewId,
          fieldValue: newViewGroup.fieldValue,
          isVisible: newViewGroup.isVisible,
          position: newViewGroup.position,
        },
      ],
    });

    if (result.status !== 'successful') {
      return;
    }

    setRecordGroupsFromViewGroups({
      viewId: currentViewId,
      mainGroupByFieldMetadataId: view.mainGroupByFieldMetadataId,
      viewGroups: [...view.viewGroups, newViewGroup],
      objectMetadataItem,
      recordIndexId: viewInstanceId ?? undefined,
    });
  };

  return { addRecordGroup };
};
