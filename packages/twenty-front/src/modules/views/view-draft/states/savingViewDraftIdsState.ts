import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const savingViewDraftIdsState = createAtomState<string[]>({
  key: 'savingViewDraftIdsState',
  defaultValue: [],
});
