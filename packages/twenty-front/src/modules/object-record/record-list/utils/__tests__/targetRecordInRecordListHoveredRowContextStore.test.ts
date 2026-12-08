import { contextStoreCurrentNativePageKeyComponentState } from '@/context-store/states/contextStoreCurrentNativePageKeyComponentState';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { RECORD_LIST_HOVERED_ROW_CONTEXT_STORE_INSTANCE_ID } from '@/object-record/record-list/constants/RecordListHoveredRowContextStoreInstanceId';
import { targetRecordInRecordListHoveredRowContextStore } from '@/object-record/record-list/utils/targetRecordInRecordListHoveredRowContextStore';
import { createStore } from 'jotai';
import { ContextStorePageType } from 'twenty-shared/types';

describe('targetRecordInRecordListHoveredRowContextStore', () => {
  it('should target the record alone in the hovered row scope, on the object, native page and view of the list', () => {
    const store = createStore();
    const recordListInstanceKey = { instanceId: 'record-list' };
    const hoveredRowInstanceKey = {
      instanceId: RECORD_LIST_HOVERED_ROW_CONTEXT_STORE_INSTANCE_ID,
    };

    store.set(
      contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(
        recordListInstanceKey,
      ),
      'object-metadata-item-id',
    );
    store.set(
      contextStoreCurrentNativePageKeyComponentState.atomFamily(
        recordListInstanceKey,
      ),
      'workflows',
    );
    store.set(
      contextStoreCurrentViewIdComponentState.atomFamily(recordListInstanceKey),
      'view-id',
    );
    store.set(
      contextStoreTargetedRecordsRuleComponentState.atomFamily(
        recordListInstanceKey,
      ),
      { mode: 'selection', selectedRecordIds: ['selected-record-id'] },
    );

    targetRecordInRecordListHoveredRowContextStore({
      store,
      recordListContextStoreInstanceId: recordListInstanceKey.instanceId,
      recordId: 'hovered-record-id',
    });

    expect(
      store.get(
        contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(
          hoveredRowInstanceKey,
        ),
      ),
    ).toBe('object-metadata-item-id');
    expect(
      store.get(
        contextStoreCurrentNativePageKeyComponentState.atomFamily(
          hoveredRowInstanceKey,
        ),
      ),
    ).toBe('workflows');
    expect(
      store.get(
        contextStoreCurrentViewIdComponentState.atomFamily(
          hoveredRowInstanceKey,
        ),
      ),
    ).toBe('view-id');
    expect(
      store.get(
        contextStoreCurrentPageTypeComponentState.atomFamily(
          hoveredRowInstanceKey,
        ),
      ),
    ).toBe(ContextStorePageType.Index);
    expect(
      store.get(
        contextStoreTargetedRecordsRuleComponentState.atomFamily(
          hoveredRowInstanceKey,
        ),
      ),
    ).toEqual({ mode: 'selection', selectedRecordIds: ['hovered-record-id'] });
    expect(
      store.get(
        contextStoreNumberOfSelectedRecordsComponentState.atomFamily(
          hoveredRowInstanceKey,
        ),
      ),
    ).toBe(1);
    expect(
      store.get(
        contextStoreTargetedRecordsRuleComponentState.atomFamily(
          recordListInstanceKey,
        ),
      ),
    ).toEqual({ mode: 'selection', selectedRecordIds: ['selected-record-id'] });
  });
});
