import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { type PrepareSplitViewNavigation } from '@/object-record/record-split-view/types/PrepareSplitViewNavigation';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneContextValue } from '@/object-record/record-split-view/types/SplitViewPaneContextValue';
import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';
import { getSplitViewSecondPaneCloseNavigation } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneCloseNavigation';

export const createSplitViewPaneNavigation = ({
  pane,
  splitView,
  appNavigator,
  revealSecondPane,
}: {
  pane: SplitViewPane;
  splitView: SplitViewRoute;
  appNavigator: AppNavigator | null;
  revealSecondPane: () => void;
}) => {
  const prepareNavigation: PrepareSplitViewNavigation = ({
    to,
    state,
    shouldStayInPane,
    parentView,
  }) => {
    const target = getSplitViewNavigation({
      pane,
      splitView,
      to,
      state,
      shouldStayInPane,
      parentView,
    });

    if (!shouldStayInPane && target.destinationPane === 'second') {
      revealSecondPane();
    }

    return target;
  };

  const navigate: SplitViewPaneContextValue['navigate'] = ({
    path,
    shouldStayInPane,
    parentView,
  }) => {
    assertIsDefinedOrThrow(appNavigator);

    const target = prepareNavigation({
      to: path,
      shouldStayInPane,
      parentView,
    });

    appNavigator.push(target.to, target.state);

    return target.destinationPane;
  };

  const closeSecondPane = () => {
    assertIsDefinedOrThrow(appNavigator);

    const target = getSplitViewSecondPaneCloseNavigation(splitView);

    appNavigator.push(target.path, target.state);
  };

  return { prepareNavigation, navigate, closeSecondPane };
};
