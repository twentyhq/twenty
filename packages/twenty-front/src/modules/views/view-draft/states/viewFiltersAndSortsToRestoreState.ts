import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';

export const viewFiltersAndSortsToRestoreState = createAtomState<{
  viewId: string;
  filtersAndSorts: ViewFiltersAndSorts | undefined;
} | null>({
  key: 'viewFiltersAndSortsToRestoreState',
  defaultValue: null,
});
