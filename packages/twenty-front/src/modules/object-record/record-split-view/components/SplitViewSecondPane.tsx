import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { AppErrorBoundary } from '@/error-handler/components/AppErrorBoundary';
import { SplitViewPaneUnavailable } from '@/object-record/record-split-view/components/SplitViewPaneUnavailable';
import { type Path } from 'react-router-dom';

type SplitViewSecondPaneProps = {
  location: Path;
};

export const SplitViewSecondPane = ({ location }: SplitViewSecondPaneProps) => (
  <ContextStoreComponentInstanceContext.Provider
    value={{ instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID }}
  >
    <AppErrorBoundary
      key={location.pathname}
      FallbackComponent={SplitViewPaneUnavailable}
      resetOnLocationChange={false}
    >
      <WorkspaceRoutes
        location={location}
        fallback={<SplitViewPaneUnavailable />}
      />
    </AppErrorBoundary>
  </ContextStoreComponentInstanceContext.Provider>
);
