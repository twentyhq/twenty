import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { EMPTY_VIEW_LIST_DRAFT } from '@/views/view-draft/constants/EmptyViewListDraft';
import { type ViewListDraft } from '@/views/view-draft/types/ViewListDraft';

export const viewListDraftState = createAtomState<ViewListDraft>({
  key: 'viewListDraftState',
  defaultValue: EMPTY_VIEW_LIST_DRAFT,
});
