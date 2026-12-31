import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const pendingSecondPaneFocusPathnameState = createAtomState<
  string | null
>({
  key: 'pane-page/pendingSecondPaneFocusPathnameState',
  defaultValue: null,
});
