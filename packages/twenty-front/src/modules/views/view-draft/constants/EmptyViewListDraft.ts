import { type ViewListDraft } from '@/views/view-draft/types/ViewListDraft';

export const EMPTY_VIEW_LIST_DRAFT: ViewListDraft = {
  positionByViewId: {},
  deletedViewIds: [],
  createdViewIds: [],
  initialViewId: undefined,
  initialFiltersAndSorts: undefined,
};
