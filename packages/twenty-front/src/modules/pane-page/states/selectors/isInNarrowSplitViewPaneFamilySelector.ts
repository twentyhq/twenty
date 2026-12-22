import { isDefined } from 'twenty-shared/utils';
import { MOBILE_VIEWPORT } from 'twenty-ui/theme';

import { paneWidthFamilyState } from '@/pane-page/states/paneWidthFamilyState';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const isInNarrowSplitViewPaneFamilySelector = createAtomFamilySelector<
  boolean,
  PanePosition | null
>({
  key: 'pane-page/isInNarrowSplitViewPaneFamilySelector',
  get:
    (panePosition) =>
    ({ get }) => {
      if (!isDefined(panePosition) || !get(isSplitViewOpenSelector)) {
        return false;
      }

      const paneWidth = get(paneWidthFamilyState, panePosition);

      return isDefined(paneWidth) && paneWidth < MOBILE_VIEWPORT;
    },
});
