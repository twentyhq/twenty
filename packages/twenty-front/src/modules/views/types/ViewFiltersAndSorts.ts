import { type View } from '@/views/types/View';

export type ViewFiltersAndSorts = Pick<
  View,
  'viewFilters' | 'viewFilterGroups' | 'viewSorts' | 'anyFieldFilterValue'
>;
