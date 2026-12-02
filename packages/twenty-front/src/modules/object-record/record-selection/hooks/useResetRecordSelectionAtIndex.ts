import { getCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getCommandMenuDropdownIdFromCommandMenuId';
import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { recordSelectionRangeComponentState } from '@/object-record/record-selection/states/recordSelectionRangeComponentState';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useResetRecordSelectionAtIndex = () => {
  const store = useStore();
  const { closeDropdown } = useCloseDropdown();

  return useCallback(
    (recordIndexId: string) => {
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

      store.set(
        hasUserSelectedAllRecordsComponentState.atomFamily(scope),
        false,
      );
      store.set(recordSelectionRangeComponentState.atomFamily(scope), null);

      closeDropdown(
        getCommandMenuDropdownIdFromCommandMenuId(
          getCommandMenuIdFromRecordIndexId(recordIndexId),
        ),
      );
    },
    [store, closeDropdown],
  );
};
