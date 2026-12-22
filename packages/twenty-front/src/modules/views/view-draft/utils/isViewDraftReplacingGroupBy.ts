import { type View } from '@/views/types/View';
import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';

export const isViewDraftReplacingGroupBy = ({
  view,
  viewDraft,
}: {
  view: Pick<View, 'mainGroupByFieldMetadataId'>;
  viewDraft: Pick<ViewDraft, 'settings'>;
}) =>
  viewDraft.settings.mainGroupByFieldMetadataId !== undefined &&
  (viewDraft.settings.mainGroupByFieldMetadataId ?? null) !==
    (view.mainGroupByFieldMetadataId ?? null);
