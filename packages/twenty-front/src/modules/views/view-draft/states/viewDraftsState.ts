import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';

export const viewDraftsState = createAtomState<Record<string, ViewDraft>>({
  key: 'viewDraftsState',
  defaultValue: {},
});
