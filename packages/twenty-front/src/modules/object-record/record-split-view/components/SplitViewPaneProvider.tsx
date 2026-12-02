import { type ReactNode, useContext, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { SplitViewPaneNavigatorProvider } from '@/object-record/record-split-view/components/SplitViewPaneNavigatorProvider';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { useCopySplitViewRecordParentView } from '@/object-record/record-split-view/hooks/useCopySplitViewRecordParentView';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewState } from '@/object-record/record-split-view/types/SplitViewState';
import { createSplitViewPaneNavigation } from '@/object-record/record-split-view/utils/createSplitViewPaneNavigation';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';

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
  const copyRecordParentView = useCopySplitViewRecordParentView();

  const paneControls = useMemo(() => {
    if (!isDefined(splitView)) {
      return null;
    }

    const { prepareNavigation, navigate, closeSecondPane } =
      createSplitViewPaneNavigation({
        pane,
        splitView,
        appNavigator,
        copyRecordParentView,
      });
    const { firstPaneLocation, secondPaneLocation } = splitView.paneLocations;
    const otherPane = pane === 'first' ? 'second' : 'first';
    const otherPaneLocation =
      otherPane === 'first' ? firstPaneLocation : secondPaneLocation;

    return {
      prepareNavigation,
      contextValue: {
        pane,
        isOtherPaneList:
          matchRecordPagePath(otherPaneLocation.pathname)?.type === 'list',
        isOtherPaneHidden: splitView.hiddenPane === otherPane,
        toggleOtherPane: () => splitView.togglePane(otherPane),
        navigate,
        closeSecondPane,
      },
    };
  }, [pane, splitView, appNavigator, copyRecordParentView]);

  return (
    <SplitViewPaneNavigatorProvider
      pane={pane}
      prepareNavigation={paneControls?.prepareNavigation}
    >
      <SplitViewPaneContext.Provider value={paneControls?.contextValue ?? null}>
        {children}
      </SplitViewPaneContext.Provider>
    </SplitViewPaneNavigatorProvider>
  );
};
