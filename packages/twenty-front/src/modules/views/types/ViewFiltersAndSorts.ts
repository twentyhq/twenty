import { type View } from '@/views/types/View';

export type ViewFiltersAndSorts = Pick<
  View,
  'viewFilters' | 'viewSorts' | 'anyFieldFilterValue'
> &
  Required<Pick<View, 'viewFilterGroups'>>;
