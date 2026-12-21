import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';

export const EMPTY_VIEW_DRAFT: ViewDraft = {
  settings: {},
  createdViewFields: [],
  viewFieldChangesById: {},
  removedViewFieldIds: [],
  viewGroups: [],
};
