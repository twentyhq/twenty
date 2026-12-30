import { type CoreObjectsSelectionStates } from '@/object-core/types/CoreObjectsSelectionStates';
import { getSelectedCoreObjectRowIds } from '@/object-core/utils/getSelectedCoreObjectRowIds';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useSelectedCoreObjectIds = ({
  selectionState,
  filterSettingsState,
}: CoreObjectsSelectionStates) => {
  const selection = useAtomStateValue(selectionState);
  const filterSettings = useAtomStateValue(filterSettingsState);

  return getSelectedCoreObjectRowIds({
    selection,
    currentFilterSettings: filterSettings,
  });
};
