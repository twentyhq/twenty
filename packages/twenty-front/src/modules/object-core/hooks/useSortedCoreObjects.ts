import { useMemo } from 'react';

import { CORE_OBJECTS_INITIAL_SORT } from '@/object-core/constants/CoreObjectsInitialSort';
import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';
import { isSortableCoreObjectTableColumn } from '@/object-core/utils/isSortableCoreObjectTableColumn';
import { useSortedArray } from '@/ui/layout/table/hooks/useSortedArray';

export const useSortedCoreObjects = <TItem>({
  tableId,
  columns,
  items,
}: {
  tableId: string;
  columns: CoreObjectTableColumn<TItem>[];
  items: TItem[];
}) => {
  const tableMetadata = useMemo(
    () => ({
      tableId,
      fields: columns.filter(isSortableCoreObjectTableColumn),
      initialSort: CORE_OBJECTS_INITIAL_SORT,
    }),
    [tableId, columns],
  );

  return useSortedArray(items, tableMetadata);
};
