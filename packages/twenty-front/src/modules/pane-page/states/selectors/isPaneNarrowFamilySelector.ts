import { isDefined } from 'twenty-shared/utils';
import { MOBILE_VIEWPORT } from 'twenty-ui/theme';

import { paneWidthFamilyState } from '@/pane-page/states/paneWidthFamilyState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const isPaneNarrowFamilySelector = createAtomFamilySelector<
  boolean,
  PanePosition
>({
  key: 'pane-page/isPaneNarrowFamilySelector',
  get:
    (panePosition) =>
    ({ get }) => {
      const paneWidth = get(paneWidthFamilyState, panePosition);

      return isDefined(paneWidth) && paneWidth < MOBILE_VIEWPORT;
    },
});
