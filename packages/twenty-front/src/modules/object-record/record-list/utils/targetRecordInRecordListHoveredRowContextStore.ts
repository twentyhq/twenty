import { contextStoreCurrentCoreObjectNameComponentState } from '@/context-store/states/contextStoreCurrentCoreObjectNameComponentState';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { RECORD_LIST_HOVERED_ROW_CONTEXT_STORE_INSTANCE_ID } from '@/object-record/record-list/constants/RecordListHoveredRowContextStoreInstanceId';
import { type useStore } from 'jotai';
import { ContextStorePageType } from 'twenty-shared/types';

export const targetRecordInRecordListHoveredRowContextStore = ({
  store,
  recordListContextStoreInstanceId,
  recordId,
}: {
  store: ReturnType<typeof useStore>;
  recordListContextStoreInstanceId: string;
  recordId: string;
}) => {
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
      contextStoreCurrentViewIdComponentState.atomFamily(recordListInstanceKey),
    ),
  );
  store.set(
    contextStoreCurrentPageTypeComponentState.atomFamily(hoveredRowInstanceKey),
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
