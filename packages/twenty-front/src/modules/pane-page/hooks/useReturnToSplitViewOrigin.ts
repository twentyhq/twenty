import { useStore } from 'jotai';
import { useCallback } from 'react';
import { createPath, type Path, useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getHistoryStepsToCloseSecondPane } from '@/pane-page/utils/getHistoryStepsToCloseSecondPane';
import { navigateHistoryWithPaneTransition } from '@/pane-page/utils/navigateHistoryWithPaneTransition';

export const useReturnToSplitViewOrigin = (
  parentAppNavigator: AppNavigator,
) => {
  const store = useStore();
  const navigate = useNavigate();

  const returnToSplitViewOrigin = useCallback(
    (firstPaneLocation: Path) => {
      const historyStepsToCloseSecondPane = getHistoryStepsToCloseSecondPane(
        store.get(panePageHistoryState.atom),
      );

      if (isDefined(historyStepsToCloseSecondPane)) {
        void navigateHistoryWithPaneTransition({
          store,
          navigate,
          historySteps: historyStepsToCloseSecondPane,
        });
        return;
      }

      parentAppNavigator.push(createPath(firstPaneLocation));
    },
    [navigate, parentAppNavigator, store],
  );

  return { returnToSplitViewOrigin };
};
