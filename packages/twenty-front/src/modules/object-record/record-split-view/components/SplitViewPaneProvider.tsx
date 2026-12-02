import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import {
  WorkspaceSurfaceContext,
  type WorkspaceSurfaceContextValue,
} from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { type ReactNode, useContext, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { SplitViewPaneNavigatorProvider } from '@/object-record/record-split-view/components/SplitViewPaneNavigatorProvider';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { type useSplitViewPaneVisibility } from '@/object-record/record-split-view/hooks/useSplitViewPaneVisibility';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { createSplitViewPaneNavigation } from '@/object-record/record-split-view/utils/createSplitViewPaneNavigation';

const SECOND_PANE_SURFACE: WorkspaceSurfaceContextValue = {
  type: 'main',
  instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
  ownsRouteLocation: true,
};

type SplitViewPaneProviderProps = {
  pane: SplitViewPane;
  splitView: SplitViewRoute | null;
  visibility: Pick<
    ReturnType<typeof useSplitViewPaneVisibility>,
    'hiddenPane' | 'togglePane'
  >;
  children: ReactNode;
};

export const SplitViewPaneProvider = ({
  pane,
  splitView,
  visibility,
  children,
}: SplitViewPaneProviderProps) => {
  const appNavigator = useContext(AppNavigatorContext);
  const parentSurface = useContext(WorkspaceSurfaceContext);

  const paneControls = useMemo(() => {
    if (!isDefined(splitView)) {
      return null;
    }

    const { prepareNavigation, navigate, closeSecondPane } =
      createSplitViewPaneNavigation({
        pane,
        splitView,
        appNavigator,
      });
    const { firstPaneLocation, secondPaneLocation } = splitView.paneLocations;
    const otherPane = pane === 'first' ? 'second' : 'first';
    const otherPaneLocation =
      otherPane === 'first' ? firstPaneLocation : secondPaneLocation;

    const { togglePane } = visibility;

    return {
      prepareNavigation,
      contextValue: {
        pane,
        isOtherPaneList: otherPaneLocation.type === 'list',
        isOtherPaneHidden: visibility.hiddenPane === otherPane,
        toggleOtherPane: isDefined(togglePane)
          ? () => togglePane(otherPane)
          : undefined,
        navigate,
        closeSecondPane,
      },
    };
  }, [pane, splitView, visibility, appNavigator]);

  return (
    <SplitViewPaneNavigatorProvider
      pane={pane}
      prepareNavigation={paneControls?.prepareNavigation}
    >
      <WorkspaceSurfaceContext.Provider
        value={
          pane === 'second' && isDefined(splitView)
            ? SECOND_PANE_SURFACE
            : parentSurface
        }
      >
        <SplitViewPaneContext.Provider
          value={paneControls?.contextValue ?? null}
        >
          {children}
        </SplitViewPaneContext.Provider>
      </WorkspaceSurfaceContext.Provider>
    </SplitViewPaneNavigatorProvider>
  );
};
