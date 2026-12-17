import { isDefined } from 'twenty-shared/utils';

import { inboxViewScopeFamilySelector } from '@/inbox/states/selectors/inboxViewScopeFamilySelector';
import { getInboxLocation } from '@/app/routing/utils/getInboxLocation';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const activeInboxViewSelector = createAtomSelector({
  key: 'activeInboxViewSelector',
  get: ({ get }) => {
    const location = getCurrentPanePageHistoryEntry(get(panePageHistoryState));

    if (!isDefined(location)) {
      return;
    }

    const inboxLocation = getInboxLocation({
      location,
      focusedPanePosition: get(focusedPanePositionState),
    });
    const viewId = new URLSearchParams(inboxLocation?.search).get('viewId');

    return isDefined(viewId)
      ? get(inboxViewScopeFamilySelector, { viewId })
      : undefined;
  },
});
