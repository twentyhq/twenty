import { type View } from '@/views/types/View';
import { type ViewGroup } from '@/views/types/ViewGroup';
import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';
import { computeViewGroupsToCreateAndUpdate } from '@/views/view-draft/utils/computeViewGroupsToCreateAndUpdate';
import { isViewDraftReplacingGroupBy } from '@/views/view-draft/utils/isViewDraftReplacingGroupBy';

export const setViewGroupsInViewDraft = ({
  view,
  viewDraft,
  viewGroups,
}: {
  view: View;
  viewDraft: ViewDraft;
  viewGroups: ViewGroup[];
}): ViewDraft => {
  const nextFieldValues = new Set(
    viewGroups.map(({ fieldValue }) => fieldValue),
  );

  const nextViewGroups = [
    ...viewDraft.viewGroups.filter(
      ({ fieldValue }) => !nextFieldValues.has(fieldValue),
    ),
    ...viewGroups.map(({ id, fieldValue, isVisible, position }) => ({
      id,
      fieldValue,
      isVisible,
      position,
    })),
  ];

  if (isViewDraftReplacingGroupBy({ view, viewDraft })) {
    return { ...viewDraft, viewGroups: nextViewGroups };
  }

  const { viewGroupsToCreate, viewGroupsToUpdate } =
    computeViewGroupsToCreateAndUpdate({
      viewGroupsToSave: nextViewGroups,
      currentViewGroups: view.viewGroups,
    });

  return {
    ...viewDraft,
    viewGroups: [...viewGroupsToUpdate, ...viewGroupsToCreate],
  };
};
