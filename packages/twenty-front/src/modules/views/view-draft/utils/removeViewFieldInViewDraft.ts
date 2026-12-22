import { type View } from '@/views/types/View';
import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';

export const removeViewFieldInViewDraft = ({
  view,
  viewDraft,
  viewFieldId,
}: {
  view: View;
  viewDraft: ViewDraft;
  viewFieldId: string;
}): ViewDraft => {
  const isSavedViewField = view.viewFields.some(({ id }) => id === viewFieldId);

  return {
    ...viewDraft,
    createdViewFields: viewDraft.createdViewFields.filter(
      ({ id }) => id !== viewFieldId,
    ),
    viewFieldChangesById: Object.fromEntries(
      Object.entries(viewDraft.viewFieldChangesById).filter(
        ([id]) => id !== viewFieldId,
      ),
    ),
    removedViewFieldIds: isSavedViewField
      ? [...viewDraft.removedViewFieldIds, viewFieldId]
      : viewDraft.removedViewFieldIds,
  };
};
