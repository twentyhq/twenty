import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { type PrepareSplitViewNavigation } from '@/object-record/record-split-view/types/PrepareSplitViewNavigation';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneContextValue } from '@/object-record/record-split-view/types/SplitViewPaneContextValue';
import { type SplitViewState } from '@/object-record/record-split-view/types/SplitViewState';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';
import { getSplitViewSecondPaneCloseNavigation } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneCloseNavigation';

export const createSplitViewPaneNavigation = ({
  pane,
  splitView,
  appNavigator,
  copyRecordParentView,
}: {
  pane: SplitViewPane;
  splitView: SplitViewState;
  appNavigator: AppNavigator | null;
  copyRecordParentView: (fromPane: SplitViewPane) => void;
}) => {
  const prepareNavigation: PrepareSplitViewNavigation = ({
    to,
    state,
    shouldStayInPane,
  }) => {
    const target = getSplitViewNavigation({
      pane,
      splitView,
      to,
      state,
      shouldStayInPane,
    });

    if (target.movesSecondPaneRecordToFirst) {
      copyRecordParentView('second');
    }

    if (!shouldStayInPane && target.destinationPane === 'second') {
      splitView.revealSecondPane();
    }

    return target;
  };

  const navigate: SplitViewPaneContextValue['navigate'] = ({
    path,
    shouldStayInPane,
  }) => {
    assertIsDefinedOrThrow(appNavigator);

    const target = prepareNavigation({ to: path, shouldStayInPane });

    appNavigator.push(target.to, target.state);

    return target.destinationPane;
  };

  const closeSecondPane = () => {
    assertIsDefinedOrThrow(appNavigator);

    const target = getSplitViewSecondPaneCloseNavigation(splitView);

    if (target.restoresList) {
      copyRecordParentView('first');
    }

    appNavigator.push(target.path);
  };

  return { prepareNavigation, navigate, closeSecondPane };
};
