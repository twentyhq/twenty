import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { recordSelectionRangeComponentState } from '@/object-record/record-selection/states/recordSelectionRangeComponentState';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';
import { type Store } from 'jotai/vanilla/store';

export const clearRecordSelectionAtIndex = ({
  store,
  recordIndexId,
}: {
  store: Store;
  recordIndexId: string;
}) => {
  const scope = { instanceId: recordIndexId };
  const selectedRecordIds = store.get(
    selectedRecordIdsComponentSelector.selectorFamily(scope),
  );

  for (const recordId of selectedRecordIds) {
    store.set(
      isRecordSelectedComponentFamilyState.atomFamily({
        instanceId: recordIndexId,
        familyKey: recordId,
      }),
      false,
    );
  }

  store.set(hasUserSelectedAllRecordsComponentState.atomFamily(scope), false);
  store.set(recordSelectionRangeComponentState.atomFamily(scope), null);
};
