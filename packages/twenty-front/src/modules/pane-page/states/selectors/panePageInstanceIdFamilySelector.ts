import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { type PanePagePointers } from '@/pane-page/types/PanePagePointers';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const panePageInstanceIdFamilySelector = createAtomFamilySelector<
  string | null,
  keyof PanePagePointers
>({
  key: 'pane-page/panePageInstanceIdFamilySelector',
  get:
    (panePagePointer) =>
    ({ get }) =>
      get(panePagePointersSelector)[panePagePointer],
});
