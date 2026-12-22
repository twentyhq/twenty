import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useSetRecordGroups } from '@/object-record/record-group/hooks/useSetRecordGroups';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { usePerformViewGroupApiPersist } from '@/views/hooks/internal/usePerformViewGroupApiPersist';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useGetViewFromState } from '@/views/hooks/useGetViewFromState';
import { type ViewGroup } from '@/views/types/ViewGroup';
import { useGetViewPersistTarget } from '@/views/view-draft/hooks/useGetViewPersistTarget';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

export const useAddRecordGroup = () => {
  const { canPersistChanges } = useCanPersistViewChanges();
  const { performViewGroupApiCreate } = usePerformViewGroupApiPersist();
  const { getViewFromState } = useGetViewFromState();
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const { setRecordGroupsFromViewGroups } = useSetRecordGroups();
  const { getViewPersistTarget } = useGetViewPersistTarget();
  const { setViewDraftGroups } = useUpdateViewDraft();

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
      id: v7(),
      fieldValue: recordId,
      isVisible: true,
      position: maxPosition + 1,
    };

    if (getViewPersistTarget(currentViewId).target === 'viewDraft') {
      setViewDraftGroups({
        viewId: currentViewId,
        viewGroups: [newViewGroup],
      });

      return;
    }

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
      mainGroupByFieldMetadataId: view.mainGroupByFieldMetadataId,
      viewGroups: [...view.viewGroups, newViewGroup],
      objectMetadataItem,
      recordIndexId,
    });
  };

  return { addRecordGroup };
};
