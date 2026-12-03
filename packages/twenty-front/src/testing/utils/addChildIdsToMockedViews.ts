import { type ViewWithRelations } from '@/views/types/ViewWithRelations';

// Mocked views predate the child id arrays that mark a view as loaded
export const addChildIdsToMockedViews = (views: ViewWithRelations[]) =>
  views.map((view) => ({
    ...view,
    viewFieldIds: view.viewFields.map(({ id }) => id),
    viewFilterIds: view.viewFilters.map(({ id }) => id),
    viewSortIds: view.viewSorts.map(({ id }) => id),
    viewGroupIds: view.viewGroups.map(({ id }) => id),
    viewFilterGroupIds: (view.viewFilterGroups ?? []).map(({ id }) => id),
    viewFieldGroupIds: (view.viewFieldGroups ?? []).map(({ id }) => id),
  }));
