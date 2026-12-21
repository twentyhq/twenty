import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';

export const isViewDraftEmpty = ({
  settings,
  viewFields,
  removedViewFieldIds,
  viewGroups,
}: ViewDraft) =>
  Object.keys(settings).length === 0 &&
  viewFields.length === 0 &&
  removedViewFieldIds.length === 0 &&
  viewGroups.length === 0;
