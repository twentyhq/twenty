import { type ViewWithRelations } from '@/views/types/ViewWithRelations';

type ViewChildren =
  | 'viewFields'
  | 'viewFilters'
  | 'viewSorts'
  | 'viewGroups'
  | 'viewFilterGroups'
  | 'viewFieldGroups';

export type FlatView = Omit<ViewWithRelations, ViewChildren> & {
  viewFieldsFullyLoaded?: boolean;
  viewFiltersFullyLoaded?: boolean;
  viewSortsFullyLoaded?: boolean;
  viewGroupsFullyLoaded?: boolean;
  viewFilterGroupsFullyLoaded?: boolean;
  viewFieldGroupsFullyLoaded?: boolean;
};
