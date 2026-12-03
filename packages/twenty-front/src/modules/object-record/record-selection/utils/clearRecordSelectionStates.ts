import { type useStore } from 'jotai';

import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { recordSelectionRangeComponentState } from '@/object-record/record-selection/states/recordSelectionRangeComponentState';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';

export const clearRecordSelectionStates = ({
  store,
  recordIndexId,
}: {
  store: ReturnType<typeof useStore>;
  recordIndexId: string;
}) => {
  const selectedRecordIds = store.get(
    selectedRecordIdsComponentSelector.selectorFamily({
      instanceId: recordIndexId,
    }),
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

  store.set(
    hasUserSelectedAllRecordsComponentState.atomFamily({
      instanceId: recordIndexId,
    }),
    false,
  );
  store.set(
    recordSelectionRangeComponentState.atomFamily({
      instanceId: recordIndexId,
    }),
    null,
  );
};
