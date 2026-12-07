import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { contextStoreCurrentCoreObjectNameComponentState } from '@/context-store/states/contextStoreCurrentCoreObjectNameComponentState';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { RECORD_LIST_HOVERED_ROW_CONTEXT_STORE_INSTANCE_ID } from '@/object-record/record-list/constants/RecordListHoveredRowContextStoreInstanceId';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useStore } from 'jotai';
import { ContextStorePageType } from 'twenty-shared/types';

export const useTargetHoveredRecordListRowInContextStore = () => {
  const store = useStore();
  const recordListContextStoreInstanceId =
    useAvailableComponentInstanceIdOrThrow(
      ContextStoreComponentInstanceContext,
    );

  const targetHoveredRecordListRowInContextStore = (recordId: string) => {
    const recordListInstanceKey = {
      instanceId: recordListContextStoreInstanceId,
    };
    const hoveredRowInstanceKey = {
      instanceId: RECORD_LIST_HOVERED_ROW_CONTEXT_STORE_INSTANCE_ID,
    };

    store.set(
      contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(
        hoveredRowInstanceKey,
      ),
      store.get(
        contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(
          recordListInstanceKey,
        ),
      ),
    );
    store.set(
      contextStoreCurrentCoreObjectNameComponentState.atomFamily(
        hoveredRowInstanceKey,
      ),
      store.get(
        contextStoreCurrentCoreObjectNameComponentState.atomFamily(
          recordListInstanceKey,
        ),
      ),
    );
    store.set(
      contextStoreCurrentViewIdComponentState.atomFamily(hoveredRowInstanceKey),
      store.get(
        contextStoreCurrentViewIdComponentState.atomFamily(
          recordListInstanceKey,
        ),
      ),
    );
    store.set(
      contextStoreCurrentPageTypeComponentState.atomFamily(
        hoveredRowInstanceKey,
      ),
      ContextStorePageType.Index,
    );
    store.set(
      contextStoreTargetedRecordsRuleComponentState.atomFamily(
        hoveredRowInstanceKey,
      ),
      { mode: 'selection', selectedRecordIds: [recordId] },
    );
    store.set(
      contextStoreNumberOfSelectedRecordsComponentState.atomFamily(
        hoveredRowInstanceKey,
      ),
      1,
    );
  };

  return { targetHoveredRecordListRowInContextStore };
};
