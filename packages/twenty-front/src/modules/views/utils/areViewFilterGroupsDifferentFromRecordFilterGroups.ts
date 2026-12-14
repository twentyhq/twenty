import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type View } from '@/views/types/View';
import { getViewFilterGroupsToCreate } from '@/views/utils/getViewFilterGroupsToCreate';
import { getViewFilterGroupsToDelete } from '@/views/utils/getViewFilterGroupsToDelete';
import { getViewFilterGroupsToUpdate } from '@/views/utils/getViewFilterGroupsToUpdate';
import { mapRecordFilterGroupToViewFilterGroup } from '@/views/utils/mapRecordFilterGroupToViewFilterGroup';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const areViewFilterGroupsDifferentFromRecordFilterGroups = ({
  view,
  recordFilterGroups,
}: {
  view: Pick<View, 'id' | 'viewFilterGroups'>;
  recordFilterGroups: RecordFilterGroup[];
}) => {
  const viewFilterGroups = view.viewFilterGroups ?? [];
  const viewFilterGroupsFromRecordFilterGroups = recordFilterGroups.map(
    (recordFilterGroup) =>
      mapRecordFilterGroupToViewFilterGroup({ recordFilterGroup, view }),
  );

  return (
    isNonEmptyArray(
      getViewFilterGroupsToCreate(
        viewFilterGroups,
        viewFilterGroupsFromRecordFilterGroups,
      ),
    ) ||
    isNonEmptyArray(
      getViewFilterGroupsToDelete(
        viewFilterGroups,
        viewFilterGroupsFromRecordFilterGroups,
      ),
    ) ||
    isNonEmptyArray(
      getViewFilterGroupsToUpdate(
        viewFilterGroups,
        viewFilterGroupsFromRecordFilterGroups,
      ),
    )
  );
};
