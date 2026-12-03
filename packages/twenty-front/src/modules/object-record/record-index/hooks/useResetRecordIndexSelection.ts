import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { getRecordIndexId } from '@/command-menu-item/edit/utils/getRecordIndexId';
import { getCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getCommandMenuDropdownIdFromCommandMenuId';
import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { clearRecordSelectionStates } from '@/object-record/record-selection/utils/clearRecordSelectionStates';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';

export const useResetRecordIndexSelection = () => {
  const store = useStore();
  const { closeDropdown } = useCloseDropdown();

  const resetRecordIndexSelection = useCallback(() => {
    const recordIndexId = getRecordIndexId(store);

    if (!isDefined(recordIndexId)) {
      return;
    }

    clearRecordSelectionStates({ store, recordIndexId });

    closeDropdown(
      getCommandMenuDropdownIdFromCommandMenuId(
        getCommandMenuIdFromRecordIndexId(recordIndexId),
      ),
    );
  }, [closeDropdown, store]);

  return { resetRecordIndexSelection };
};
