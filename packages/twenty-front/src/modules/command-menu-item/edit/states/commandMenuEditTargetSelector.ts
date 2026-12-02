import { SidePanelPages } from 'twenty-shared/types';

import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { sidePanelTargetSelector } from '@/side-panel/states/sidePanelTargetSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const commandMenuEditTargetSelector = createAtomSelector({
  key: 'commandMenuEditTargetSelector',
  get: ({ get }) => ({
    ...get(sidePanelTargetSelector),
    isEditing:
      get(sidePanelNavigationStackState).at(-1)?.page ===
      SidePanelPages.CommandMenuEdit,
  }),
  areEqual: isDeeplyEqual,
});
