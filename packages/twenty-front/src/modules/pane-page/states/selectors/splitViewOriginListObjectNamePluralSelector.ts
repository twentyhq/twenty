import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getSplitViewOriginListObjectNamePlural } from '@/pane-page/utils/getSplitViewOriginListObjectNamePlural';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const splitViewOriginListObjectNamePluralSelector = createAtomSelector({
  key: 'pane-page/splitViewOriginListObjectNamePluralSelector',
  get: ({ get }) =>
    getSplitViewOriginListObjectNamePlural(get(panePageHistoryState)),
});
