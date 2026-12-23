import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { type useStore } from 'jotai';
import { ContextStorePageType } from 'twenty-shared/types';

export const targetRecordInContextStore = ({
  store,
  contextStoreInstanceId,
  objectMetadataItemId,
  recordId,
}: {
  store: ReturnType<typeof useStore>;
  contextStoreInstanceId: string;
  objectMetadataItemId: string;
  recordId: string;
}) => {
  const instanceKey = { instanceId: contextStoreInstanceId };

  store.set(
    contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(
      instanceKey,
    ),
    objectMetadataItemId,
  );
  store.set(
    contextStoreCurrentPageTypeComponentState.atomFamily(instanceKey),
    ContextStorePageType.Record,
  );
  store.set(
    contextStoreTargetedRecordsRuleComponentState.atomFamily(instanceKey),
    { mode: 'selection', selectedRecordIds: [recordId] },
  );
  store.set(
    contextStoreNumberOfSelectedRecordsComponentState.atomFamily(instanceKey),
    1,
  );
};
