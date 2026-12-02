import { useStore } from 'jotai';
import { useCallback } from 'react';
import { OpenRecordIn, SidePanelPages } from 'twenty-shared/types';

import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { useRecordOpeningDestination } from '@/object-record/hooks/useRecordOpeningDestination';
import { useOpenRecord } from '@/object-record/hooks/useOpenRecord';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const useOpenRecordFromIndexView = () => {
  const { recordIndexId, objectNameSingular, objectMetadataItem } =
    useRecordIndexContextOrThrow();

  const openRecord = useOpenRecord(objectMetadataItem);
  const openRecordIn = useRecordOpeningDestination(
    objectMetadataItem.nameSingular,
  );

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

  const { closeSidePanelMenu } = useCloseSidePanelMenu();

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

      if (openRecordIn !== OpenRecordIn.SIDE_PANEL && !isSidePanelAiChat) {
        closeSidePanelMenu();
      }

      const isContextStoreViewOfThisObject =
        store.get(contextStoreCurrentObjectMetadataItemId) ===
        objectMetadataItem.id;
      const destinationInstanceId = openRecord({
        openRecordIn,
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
      openRecordIn,
      closeSidePanelMenu,
      store,
    ],
  );

  return { openRecordFromIndexView };
};
