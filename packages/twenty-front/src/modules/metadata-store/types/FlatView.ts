import { type ViewWithRelations } from '@/views/types/ViewWithRelations';

type ViewChildren =
  | 'viewFields'
  | 'viewFilters'
  | 'viewSorts'
  | 'viewGroups'
  | 'viewFilterGroups'
  | 'viewFieldGroups';

// Set from the children a view was loaded with; a view from minimal metadata has none
export type FlatView = Omit<ViewWithRelations, ViewChildren> & {
  viewFieldIds?: string[];
  viewFilterIds?: string[];
  viewSortIds?: string[];
  viewGroupIds?: string[];
  viewFilterGroupIds?: string[];
  viewFieldGroupIds?: string[];
};
