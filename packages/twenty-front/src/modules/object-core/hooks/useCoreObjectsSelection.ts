import { useEffect, useMemo } from 'react';

import { EMPTY_CORE_OBJECTS_SELECTION } from '@/object-core/constants/EmptyCoreObjectsSelection';
import { type CoreObjectsSelectionStates } from '@/object-core/types/CoreObjectsSelectionStates';
import { getSelectedCoreObjectRowIds } from '@/object-core/utils/getSelectedCoreObjectRowIds';
import { toggleRowIdInSelection } from '@/object-core/utils/toggleRowIdInSelection';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useCoreObjectsSelection = <TItem extends { id: string }>({
  items,
  selectionState,
  filterSettingsState,
}: CoreObjectsSelectionStates & { items: TItem[] }) => {
  const [selection, setSelection] = useAtomState(selectionState);
  const filterSettings = useAtomStateValue(filterSettingsState);

  useEffect(
    () => () => setSelection(EMPTY_CORE_OBJECTS_SELECTION),
    [setSelection],
  );

  const selectionRowIds = getSelectedCoreObjectRowIds({
    selection,
    currentFilterSettings: filterSettings,
  });

  const selectedItems = useMemo(() => {
    const selectionRowIdSet = new Set(selectionRowIds);

    return items.filter(({ id }) => selectionRowIdSet.has(id));
  }, [items, selectionRowIds]);

  const selectRows = (rowIds: string[]) =>
    setSelection({ filterSettings, rowIds });

  const toggleRow = (rowId: string) =>
    selectRows(
      toggleRowIdInSelection({ selectedRowIds: selectionRowIds, rowId }),
    );

  return {
    selectedItems,
    selectedRowIds: selectedItems.map(({ id }) => id),
    selectedRowCount: selectionRowIds.length,
    toggleRow,
    selectRows,
  };
};
