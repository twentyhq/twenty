import { useEffect, useState } from 'react';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getReleasedPanePageIds } from '@/pane-page/utils/getReleasedPanePageIds';
import { releaseComponentStatesByInstanceIdPart } from '@/ui/utilities/state/component-state/utils/releaseComponentStatesByInstanceIdPart';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const PanePageStateReleaseEffect = () => {
  const panePageHistory = useAtomStateValue(panePageHistoryState);

  const [previousPanePageHistory, setPreviousPanePageHistory] =
    useState(panePageHistory);

  useEffect(() => {
    if (panePageHistory === previousPanePageHistory) {
      return;
    }

    setPreviousPanePageHistory(panePageHistory);

    getReleasedPanePageIds({
      previousPanePageHistory,
      panePageHistory,
    }).forEach(releaseComponentStatesByInstanceIdPart);
  }, [panePageHistory, previousPanePageHistory]);

  return null;
};
