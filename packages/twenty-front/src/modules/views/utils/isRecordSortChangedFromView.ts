import { isNonEmptyArray } from 'twenty-shared/utils';

import { type RecordSort } from '@/object-record/record-sort/types/RecordSort';
import { type ViewSort } from '@/views/types/ViewSort';
import { getViewSortsToCreate } from '@/views/utils/getViewSortsToCreate';
import { getViewSortsToUpdate } from '@/views/utils/getViewSortsToUpdate';
import { mapRecordSortToViewSort } from '@/views/utils/mapRecordSortToViewSort';

export const isRecordSortChangedFromView = ({
  recordSort,
  viewSorts,
}: {
  recordSort: RecordSort;
  viewSorts: ViewSort[];
}) => {
  const newViewSorts = [mapRecordSortToViewSort(recordSort)];

  return (
    isNonEmptyArray(getViewSortsToCreate(viewSorts, newViewSorts)) ||
    isNonEmptyArray(getViewSortsToUpdate(viewSorts, newViewSorts))
  );
};
