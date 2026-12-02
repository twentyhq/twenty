import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { SplitViewPaneNavigatorProvider } from '@/object-record/record-split-view/components/SplitViewPaneNavigatorProvider';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import {
  SplitViewPaneContext,
  type SplitViewPaneContextValue,
} from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';

type SplitViewSecondPaneProps = {
  splitViewPaneContextValue: SplitViewPaneContextValue;
  splitViewHistoryState: SplitViewHistoryState;
  onSecondPaneNavigation: () => void;
};

export const SplitViewSecondPane = ({
  splitViewPaneContextValue,
  splitViewHistoryState,
  onSecondPaneNavigation,
}: SplitViewSecondPaneProps) => (
  <ContextStoreComponentInstanceContext.Provider
    value={{ instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID }}
  >
    <WorkspaceSurfaceContext.Provider
      value={{
        type: 'main',
        instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
        ownsRouteLocation: false,
      }}
    >
      <SplitViewPaneNavigatorProvider
        pane="second"
        paneLocations={splitViewPaneContextValue.paneLocations}
        splitViewHistoryState={splitViewHistoryState}
        onSecondPaneNavigation={onSecondPaneNavigation}
      >
        <SplitViewPaneContext.Provider value={splitViewPaneContextValue}>
          <WorkspaceRoutes
            location={
              splitViewPaneContextValue.paneLocations.secondPaneLocation
            }
            shouldProvideRouteContextStore
          />
        </SplitViewPaneContext.Provider>
      </SplitViewPaneNavigatorProvider>
    </WorkspaceSurfaceContext.Provider>
  </ContextStoreComponentInstanceContext.Provider>
);
