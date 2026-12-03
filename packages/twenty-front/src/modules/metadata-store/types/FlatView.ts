import { type ViewWithRelations } from '@/views/types/ViewWithRelations';

type ViewChildren =
  | 'viewFields'
  | 'viewFilters'
  | 'viewSorts'
  | 'viewGroups'
  | 'viewFilterGroups'
  | 'viewFieldGroups';

// The child id arrays come with FindManyViews; a view without them has not been loaded
export type FlatView = Omit<ViewWithRelations, ViewChildren> & {
  viewFieldIds?: string[];
  viewFilterIds?: string[];
  viewSortIds?: string[];
  viewGroupIds?: string[];
  viewFilterGroupIds?: string[];
  viewFieldGroupIds?: string[];
};
