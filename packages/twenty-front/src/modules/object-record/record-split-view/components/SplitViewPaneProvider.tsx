import { type ReactNode, useContext, useMemo } from 'react';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { SplitViewPaneNavigatorProvider } from '@/object-record/record-split-view/components/SplitViewPaneNavigatorProvider';
import {
  SplitViewPaneContext,
  type SplitViewPaneContextValue,
} from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewState } from '@/object-record/record-split-view/types/SplitViewState';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';
import { getSplitViewPaneLocationFromTo } from '@/object-record/record-split-view/utils/getSplitViewPaneLocationFromTo';
import { getSplitViewSecondPaneClosePath } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneClosePath';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';

type SplitViewPaneProviderProps = {
  pane: SplitViewPane;
  splitView: SplitViewState | null;
  children: ReactNode;
};

export const SplitViewPaneProvider = ({
  pane,
  splitView,
  children,
}: SplitViewPaneProviderProps) => {
  const appNavigator = useContext(AppNavigatorContext);

  const paneContextValue = useMemo<SplitViewPaneContextValue | null>(() => {
    if (!isDefined(splitView)) {
      return null;
    }

    const { paneLocations, splitViewHistoryState } = splitView;
    const otherPane = pane === 'first' ? 'second' : 'first';

    return {
      pane,
      paneLocations,
      isOtherPaneHidden: splitView.hiddenPane === otherPane,
      toggleOtherPane: () => splitView.togglePane(otherPane),
      openInPane: (path) => {
        assertIsDefinedOrThrow(appNavigator);

        const navigation = getSplitViewNavigation({
          pane,
          paneLocations,
          splitViewHistoryState,
          destinationLocation: getSplitViewPaneLocationFromTo(path),
          shouldStayInPane: true,
        });

        if (!isDefined(navigation)) {
          appNavigator.push(path);

          return;
        }

        appNavigator.push(
          navigation.path,
          getStateWithSplitViewHistoryState({
            splitViewHistoryState: navigation.splitViewHistoryState,
          }),
        );
      },
      closeSecondPane: () => {
        assertIsDefinedOrThrow(appNavigator);

        appNavigator.push(
          getSplitViewSecondPaneClosePath({
            paneLocations,
            splitViewHistoryState,
          }),
        );
      },
    };
  }, [pane, splitView, appNavigator]);

  return (
    <SplitViewPaneNavigatorProvider pane={pane} splitView={splitView}>
      <SplitViewPaneContext.Provider value={paneContextValue}>
        {children}
      </SplitViewPaneContext.Provider>
    </SplitViewPaneNavigatorProvider>
  );
};
