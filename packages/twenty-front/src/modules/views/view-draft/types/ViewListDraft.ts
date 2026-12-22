import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';

export type ViewListDraft = {
  positionByViewId: Record<string, number>;
  deletedViewIds: string[];
  createdViewIds: string[];
  initialViewId: string | undefined;
  initialFiltersAndSorts: ViewFiltersAndSorts | undefined;
};
