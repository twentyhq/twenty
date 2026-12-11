import { type RecordSort } from '@/object-record/record-sort/types/RecordSort';
import { type ViewSort } from '@/views/types/ViewSort';
import { getViewSortsToCreate } from '@/views/utils/getViewSortsToCreate';
import { getViewSortsToDelete } from '@/views/utils/getViewSortsToDelete';
import { getViewSortsToUpdate } from '@/views/utils/getViewSortsToUpdate';
import { mapRecordSortToViewSort } from '@/views/utils/mapRecordSortToViewSort';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const areViewSortsDifferentFromRecordSorts = ({
  viewSorts,
  recordSorts,
}: {
  viewSorts: ViewSort[];
  recordSorts: RecordSort[];
}) => {
  const viewSortsFromRecordSorts = recordSorts.map(mapRecordSortToViewSort);

  return (
    isNonEmptyArray(
      getViewSortsToCreate(viewSorts, viewSortsFromRecordSorts),
    ) ||
    isNonEmptyArray(
      getViewSortsToDelete(viewSorts, viewSortsFromRecordSorts),
    ) ||
    isNonEmptyArray(getViewSortsToUpdate(viewSorts, viewSortsFromRecordSorts))
  );
};
