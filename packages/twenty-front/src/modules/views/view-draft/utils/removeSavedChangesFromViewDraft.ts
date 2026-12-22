import isEmpty from 'lodash.isempty';

import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

const omitSavedValues = <TValues extends object>(
  values: TValues,
  savedValues: Partial<TValues> = {},
) =>
  Object.fromEntries(
    Object.entries(values).filter(
      ([key, value]) =>
        !(
          key in savedValues &&
          isDeeplyEqual(savedValues[key as keyof TValues], value)
        ),
    ),
  );

// An edit made while the save was running replaces its draft entry, so it is kept
export const removeSavedChangesFromViewDraft = ({
  viewDraft,
  savedViewDraft,
}: {
  viewDraft: ViewDraft;
  savedViewDraft: ViewDraft;
}): ViewDraft => ({
  settings: omitSavedValues(viewDraft.settings, savedViewDraft.settings),
  createdViewFields: viewDraft.createdViewFields.filter(
    (viewField) => !savedViewDraft.createdViewFields.includes(viewField),
  ),
  viewFieldChangesById: Object.fromEntries(
    Object.entries(viewDraft.viewFieldChangesById)
      .map(([viewFieldId, viewFieldChanges]) => [
        viewFieldId,
        omitSavedValues(
          viewFieldChanges,
          savedViewDraft.viewFieldChangesById[viewFieldId],
        ),
      ])
      .filter(([, remainingChanges]) => !isEmpty(remainingChanges)),
  ),
  removedViewFieldIds: viewDraft.removedViewFieldIds.filter(
    (viewFieldId) => !savedViewDraft.removedViewFieldIds.includes(viewFieldId),
  ),
  viewGroups: viewDraft.viewGroups.filter(
    (viewGroup) => !savedViewDraft.viewGroups.includes(viewGroup),
  ),
  ...(viewDraft.filtersAndSorts !== savedViewDraft.filtersAndSorts && {
    filtersAndSorts: viewDraft.filtersAndSorts,
  }),
});
