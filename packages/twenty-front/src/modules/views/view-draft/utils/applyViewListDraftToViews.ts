import { type ViewWithRelations } from '@/views/types/ViewWithRelations';
import { type ViewListDraft } from '@/views/view-draft/types/ViewListDraft';

export const applyViewListDraftToViews = ({
  views,
  viewListDraft,
}: {
  views: ViewWithRelations[];
  viewListDraft: Pick<ViewListDraft, 'positionByViewId' | 'deletedViewIds'>;
}): ViewWithRelations[] => {
  const { positionByViewId, deletedViewIds } = viewListDraft;

  if (
    deletedViewIds.length === 0 &&
    Object.keys(positionByViewId).length === 0
  ) {
    return views;
  }

  return views
    .filter((view) => !deletedViewIds.includes(view.id))
    .map((view) =>
      view.id in positionByViewId
        ? { ...view, position: positionByViewId[view.id] }
        : view,
    );
};
