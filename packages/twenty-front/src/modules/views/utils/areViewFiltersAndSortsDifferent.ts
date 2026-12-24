import { type View } from '@/views/types/View';
import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';
import { computeViewFiltersAndSortsChanges } from '@/views/utils/computeViewFiltersAndSortsChanges';

export const areViewFiltersAndSortsDifferent = (
  savedFiltersAndSorts: Pick<View, keyof ViewFiltersAndSorts>,
  filtersAndSorts: ViewFiltersAndSorts,
) => {
  const { isAnyFieldFilterValueChanged, ...listChanges } =
    computeViewFiltersAndSortsChanges({
      savedFiltersAndSorts,
      filtersAndSorts,
    });

  return (
    isAnyFieldFilterValueChanged ||
    Object.values(listChanges).some((changes) => changes.length > 0)
  );
};
