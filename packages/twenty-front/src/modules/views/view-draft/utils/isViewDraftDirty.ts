import { isDefined } from 'twenty-shared/utils';

import { type View } from '@/views/types/View';
import { areViewFiltersAndSortsDifferent } from '@/views/utils/areViewFiltersAndSortsDifferent';
import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';
import { computeViewDraftChanges } from '@/views/view-draft/utils/computeViewDraftChanges';

export const isViewDraftDirty = ({
  view,
  viewDraft,
}: {
  view: View;
  viewDraft: ViewDraft;
}) => {
  const { settingsToUpdate, ...listChanges } = computeViewDraftChanges({
    view,
    viewDraft,
  });

  return (
    Object.keys(settingsToUpdate).length > 0 ||
    Object.values(listChanges).some((changes) => changes.length > 0) ||
    (isDefined(viewDraft.filtersAndSorts) &&
      areViewFiltersAndSortsDifferent(view, viewDraft.filtersAndSorts))
  );
};
