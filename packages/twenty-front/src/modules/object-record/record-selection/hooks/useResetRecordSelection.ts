import { useStore } from 'jotai';
import { useCallback } from 'react';

import { getCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getCommandMenuDropdownIdFromCommandMenuId';
import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { recordSelectionRangeComponentState } from '@/object-record/record-selection/states/recordSelectionRangeComponentState';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';

export const useResetRecordSelection = (recordIndexId?: string) => {
  const instanceId = useAvailableComponentInstanceIdOrThrow(
    RecordSelectionComponentInstanceContext,
    recordIndexId,
  );

  const { closeDropdown } = useCloseDropdown();
  const store = useStore();

  const resetRecordSelectionForInstance = useCallback(
    (recordSelectionInstanceId: string) => {
      const instanceKey = { instanceId: recordSelectionInstanceId };
      const selectedRecordIds = store.get(
        selectedRecordIdsComponentSelector.selectorFamily(instanceKey),
      );

      for (const recordId of selectedRecordIds) {
        store.set(
          isRecordSelectedComponentFamilyState.atomFamily({
            ...instanceKey,
            familyKey: recordId,
          }),
          false,
        );
      }

      store.set(
        hasUserSelectedAllRecordsComponentState.atomFamily(instanceKey),
        false,
      );
      store.set(
        recordSelectionRangeComponentState.atomFamily(instanceKey),
        null,
      );

      closeDropdown(
        getCommandMenuDropdownIdFromCommandMenuId(
          getCommandMenuIdFromRecordIndexId(recordSelectionInstanceId),
        ),
      );
    },
    [closeDropdown, store],
  );

  const resetRecordSelection = useCallback(
    () => resetRecordSelectionForInstance(instanceId),
    [instanceId, resetRecordSelectionForInstance],
  );

  return {
    resetRecordSelection,
    resetRecordSelectionForInstance,
  };
};
