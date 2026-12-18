import { useStore } from 'jotai';
import { useCallback } from 'react';
import { createPath, type Path, useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getHistoryDeltaToSplitViewOrigin } from '@/pane-page/utils/getHistoryDeltaToSplitViewOrigin';

export const useReturnToSplitViewOrigin = (
  parentAppNavigator: AppNavigator,
) => {
  const store = useStore();
  const navigate = useNavigate();

  const returnToSplitViewOrigin = useCallback(
    (firstPaneLocation: Path) => {
      const historyDeltaToSplitViewOrigin = getHistoryDeltaToSplitViewOrigin(
        store.get(panePageHistoryState.atom),
      );

      if (isDefined(historyDeltaToSplitViewOrigin)) {
        void navigate(historyDeltaToSplitViewOrigin);
        return;
      }

      parentAppNavigator.push(createPath(firstPaneLocation));
    },
    [navigate, parentAppNavigator, store],
  );

  return { returnToSplitViewOrigin };
};
