import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const panePageInstanceIdFamilySelector = createAtomFamilySelector<
  string | null,
  PanePosition
>({
  key: 'pane-page/panePageInstanceIdFamilySelector',
  get:
    (panePosition) =>
    ({ get }) =>
      get(panePagePointersSelector)[panePosition],
});
