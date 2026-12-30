import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { buildRecordShowParentViewInitialization } from '@/context-store/utils/buildRecordShowParentViewInitialization';
import { useOpenRecord } from '@/object-record/hooks/useOpenRecord';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { buildRecordShowParentView } from '@/object-record/record-index/utils/buildRecordShowParentView';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useOpenRecordFromIndexView = () => {
  const { recordIndexId, objectNameSingular, objectMetadataItem } =
    useRecordIndexContextOrThrow();
  const currentViewIdState = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );

  const { openRecord } = useOpenRecord();

  const store = useStore();

  const openRecordFromIndexView = useCallback(
    ({ recordId }: { recordId: string }) => {
      const parentView = buildRecordShowParentView({
        store,
        recordIndexId,
        objectMetadataItem,
        currentViewId: store.get(currentViewIdState),
      });

      openRecord({
        objectNameSingular,
        recordId,
        shouldResetSidePanelNavigationStack: true,
        // Related lists read this from their own page's store, so set it on the destination.
        onDestinationPageInitialization:
          buildRecordShowParentViewInitialization({ store, parentView }),
      });
    },
    [
      currentViewIdState,
      objectMetadataItem,
      recordIndexId,
      objectNameSingular,
      openRecord,
      store,
    ],
  );

  return { openRecordFromIndexView };
};
