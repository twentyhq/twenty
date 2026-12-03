import { v4 } from 'uuid';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { type PrepareSplitViewNavigation } from '@/object-record/record-split-view/types/PrepareSplitViewNavigation';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneContextValue } from '@/object-record/record-split-view/types/SplitViewPaneContextValue';
import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { buildSplitViewNavigationFromPane } from '@/object-record/record-split-view/utils/buildSplitViewNavigationFromPane';
import { buildSplitViewNavigationForSecondPaneClose } from '@/object-record/record-split-view/utils/buildSplitViewNavigationForSecondPaneClose';

export const createSplitViewPaneNavigation = ({
  pane,
  getSplitView,
  appNavigator,
}: {
  pane: SplitViewPane;
  getSplitView: () => SplitViewRoute | null;
  appNavigator: AppNavigator | null;
}) => {
  const prepareNavigation: PrepareSplitViewNavigation = (target) => {
    const splitView = getSplitView();

    if (!isDefined(splitView)) {
      return { to: target.to, state: target.state };
    }

    return buildSplitViewNavigationFromPane({
      ...target,
      pane,
      splitView,
      navigationId: v4(),
    });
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
  };

  const closeSecondPane = () => {
    const splitView = getSplitView();

    assertIsDefinedOrThrow(appNavigator);
    assertIsDefinedOrThrow(splitView);

    const target = buildSplitViewNavigationForSecondPaneClose(splitView);

    appNavigator.push(target.path, target.state);
  };

  return { prepareNavigation, navigate, closeSecondPane };
};
