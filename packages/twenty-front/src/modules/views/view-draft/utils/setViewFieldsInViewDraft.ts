import { type View } from '@/views/types/View';
import { type ViewField } from '@/views/types/ViewField';
import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';
import { computeViewFieldsToCreateAndUpdate } from '@/views/view-draft/utils/computeViewFieldsToCreateAndUpdate';

export const setViewFieldsInViewDraft = ({
  view,
  viewDraft,
  viewFields,
}: {
  view: View;
  viewDraft: ViewDraft;
  viewFields: ViewField[];
}): ViewDraft => {
  const nextViewFieldIds = new Set(viewFields.map(({ id }) => id));

  const nextViewFields = [
    ...viewDraft.viewFields.filter(({ id }) => !nextViewFieldIds.has(id)),
    ...viewFields,
  ];

  const { viewFieldsToCreate, viewFieldsToUpdate } =
    computeViewFieldsToCreateAndUpdate({
      viewId: view.id,
      viewFieldsToSave: nextViewFields,
      currentViewFields: view.viewFields,
    });

  const changedViewFieldIds = new Set([
    ...viewFieldsToCreate.map(({ id }) => id),
    ...viewFieldsToUpdate.map(({ input }) => input.id),
  ]);

  return {
    ...viewDraft,
    viewFields: nextViewFields.filter(({ id }) => changedViewFieldIds.has(id)),
    removedViewFieldIds: viewDraft.removedViewFieldIds.filter(
      (viewFieldId) => !nextViewFieldIds.has(viewFieldId),
    ),
  };
};
