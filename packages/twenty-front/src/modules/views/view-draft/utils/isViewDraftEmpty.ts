import { isDefined } from 'twenty-shared/utils';

import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';

export const isViewDraftEmpty = ({
  settings,
  createdViewFields,
  viewFieldChangesById,
  removedViewFieldIds,
  viewGroups,
  filtersAndSorts,
}: ViewDraft) =>
  Object.keys(settings).length === 0 &&
  createdViewFields.length === 0 &&
  Object.keys(viewFieldChangesById).length === 0 &&
  removedViewFieldIds.length === 0 &&
  viewGroups.length === 0 &&
  !isDefined(filtersAndSorts);
