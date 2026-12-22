import { isDefined } from 'twenty-shared/utils';

import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';
import { getViewFilterGroupsToCreate } from '@/views/utils/getViewFilterGroupsToCreate';
import { getViewFilterGroupsToDelete } from '@/views/utils/getViewFilterGroupsToDelete';
import { getViewFilterGroupsToUpdate } from '@/views/utils/getViewFilterGroupsToUpdate';
import { getViewFiltersToCreate } from '@/views/utils/getViewFiltersToCreate';
import { getViewFiltersToDelete } from '@/views/utils/getViewFiltersToDelete';
import { getViewFiltersToUpdate } from '@/views/utils/getViewFiltersToUpdate';
import { getViewSortsToCreate } from '@/views/utils/getViewSortsToCreate';
import { getViewSortsToDelete } from '@/views/utils/getViewSortsToDelete';
import { getViewSortsToUpdate } from '@/views/utils/getViewSortsToUpdate';
import { isViewAnyFieldFilterDifferentFromAnyFieldFilter } from '@/views/utils/isViewAnyFieldFilterDifferentFromAnyFieldFilter';

export const computeViewFiltersAndSortsChanges = ({
  savedFiltersAndSorts,
  filtersAndSorts,
}: {
  savedFiltersAndSorts: ViewFiltersAndSorts;
  filtersAndSorts: ViewFiltersAndSorts;
}) => {
  const {
    viewFilters: savedViewFilters,
    viewFilterGroups: savedViewFilterGroups = [],
    viewSorts: savedViewSorts,
    anyFieldFilterValue: savedAnyFieldFilterValue,
  } = savedFiltersAndSorts;
  const {
    viewFilters,
    viewFilterGroups = [],
    viewSorts,
    anyFieldFilterValue,
  } = filtersAndSorts;

  const viewFilterGroupIdsToDelete = getViewFilterGroupsToDelete(
    savedViewFilterGroups,
    viewFilterGroups,
  ).map(({ id }) => id);

  return {
    viewSortsToCreate: getViewSortsToCreate(savedViewSorts, viewSorts),
    viewSortsToUpdate: getViewSortsToUpdate(savedViewSorts, viewSorts),
    viewSortsToDelete: getViewSortsToDelete(savedViewSorts, viewSorts),
    viewFilterGroupsToCreate: getViewFilterGroupsToCreate(
      savedViewFilterGroups,
      viewFilterGroups,
    ),
    viewFilterGroupsToUpdate: getViewFilterGroupsToUpdate(
      savedViewFilterGroups,
      viewFilterGroups,
    ),
    viewFilterGroupIdsToDelete,
    viewFiltersToCreate: getViewFiltersToCreate(savedViewFilters, viewFilters),
    viewFiltersToUpdate: getViewFiltersToUpdate(savedViewFilters, viewFilters),
    // The server deletes the filters of a deleted group
    viewFiltersToDelete: getViewFiltersToDelete(
      savedViewFilters,
      viewFilters,
    ).filter(
      ({ viewFilterGroupId }) =>
        !isDefined(viewFilterGroupId) ||
        !viewFilterGroupIdsToDelete.includes(viewFilterGroupId),
    ),
    isAnyFieldFilterValueChanged:
      isViewAnyFieldFilterDifferentFromAnyFieldFilter({
        viewAnyFieldFilterValue: savedAnyFieldFilterValue,
        anyFieldFilterValue: anyFieldFilterValue ?? '',
      }),
  };
};
