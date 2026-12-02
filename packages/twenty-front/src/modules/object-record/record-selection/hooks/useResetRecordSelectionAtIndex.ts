import { clearRecordSelectionAtIndex } from '@/object-record/record-selection/utils/clearRecordSelectionAtIndex';
import { getCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getCommandMenuDropdownIdFromCommandMenuId';
import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useResetRecordSelectionAtIndex = () => {
  const store = useStore();
  const { closeDropdown } = useCloseDropdown();

  return useCallback(
    (recordIndexId: string) => {
      clearRecordSelectionAtIndex({ store, recordIndexId });

      closeDropdown(
        getCommandMenuDropdownIdFromCommandMenuId(
          getCommandMenuIdFromRecordIndexId(recordIndexId),
        ),
      );
    },
    [store, closeDropdown],
  );
};
