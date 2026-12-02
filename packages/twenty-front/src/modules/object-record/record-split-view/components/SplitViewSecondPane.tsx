import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { type SplitViewPaneLocation } from '@/object-record/record-split-view/types/SplitViewPaneLocation';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';

type SplitViewSecondPaneProps = {
  location: SplitViewPaneLocation;
};

export const SplitViewSecondPane = ({ location }: SplitViewSecondPaneProps) => (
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
      <WorkspaceRoutes location={location} shouldProvideRouteContextStore />
    </WorkspaceSurfaceContext.Provider>
  </ContextStoreComponentInstanceContext.Provider>
);
