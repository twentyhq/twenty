import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const isPanePageInPaneFamilySelector = createAtomFamilySelector<
  boolean,
  string
>({
  key: 'pane-page/isPanePageInPaneFamilySelector',
  get:
    (panePageInstanceId) =>
    ({ get }) => {
      const { first, second } = get(panePagePointersSelector);

      return panePageInstanceId === first || panePageInstanceId === second;
    },
});
