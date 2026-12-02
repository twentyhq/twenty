import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';

import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { useOpenRecord } from '@/object-record/hooks/useOpenRecord';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const useOpenRecordFromIndexView = () => {
  const { recordIndexId, objectNameSingular, objectMetadataItem } =
    useRecordIndexContextOrThrow();

  const { openRecord, opensInSidePanel } = useOpenRecord(objectMetadataItem);

  const currentRecordFilters = useAtomComponentStateCallbackState(
    currentRecordFiltersComponentState,
    recordIndexId,
  );

  const currentRecordSorts = useAtomComponentStateCallbackState(
    currentRecordSortsComponentState,
    recordIndexId,
  );

  const currentRecordFilterGroups = useAtomComponentStateCallbackState(
    currentRecordFilterGroupsComponentState,
    recordIndexId,
  );

  const contextStoreCurrentObjectMetadataItemId =
    useAtomComponentStateCallbackState(
      contextStoreCurrentObjectMetadataItemIdComponentState,
    );

  const contextStoreCurrentViewId = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );

  const { closeSidePanelMenu } = useSidePanelMenu();

  const store = useStore();

  const openRecordFromIndexView = useCallback(
    ({ recordId }: { recordId: string }) => {
      const parentView = {
        parentViewComponentId: recordIndexId,
        parentViewObjectNameSingular: objectNameSingular,
        parentViewFilterGroups: store.get(currentRecordFilterGroups),
        parentViewFilters: store.get(currentRecordFilters),
        parentViewSorts: store.get(currentRecordSorts),
      };
      const isSidePanelAiChat =
        store.get(sidePanelPageInfoSelector.atom).page === SidePanelPages.AskAI;

      if (!opensInSidePanel && !isSidePanelAiChat) {
        closeSidePanelMenu();
      }

      const isContextStoreViewOfThisObject =
        store.get(contextStoreCurrentObjectMetadataItemId) ===
        objectMetadataItem.id;
      const destinationInstanceId = openRecord({
        recordId,
        listViewId: isContextStoreViewOfThisObject
          ? store.get(contextStoreCurrentViewId)
          : undefined,
        resetSidePanelNavigationStack: true,
      });

      store.set(
        contextStoreRecordShowParentViewComponentState.atomFamily({
          instanceId: destinationInstanceId,
        }),
        parentView,
      );
    },
    [
      currentRecordFilters,
      currentRecordSorts,
      currentRecordFilterGroups,
      contextStoreCurrentObjectMetadataItemId,
      contextStoreCurrentViewId,
      recordIndexId,
      objectNameSingular,
      objectMetadataItem,
      openRecord,
      opensInSidePanel,
      closeSidePanelMenu,
      store,
    ],
  );

  return { openRecordFromIndexView };
};
