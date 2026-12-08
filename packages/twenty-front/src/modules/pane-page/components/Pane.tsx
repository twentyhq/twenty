import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { type Path } from 'react-router-dom';

import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { PaneNavigatorProvider } from '@/pane-page/components/PaneNavigatorProvider';
import { SPLIT_VIEW_LIST_PANE_WIDTH } from '@/pane-page/constants/SplitViewListPaneWidth';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

const StyledPane = styled.div`
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;

  &[data-has-list-pane-width='true'] {
    flex: 0 0 ${SPLIT_VIEW_LIST_PANE_WIDTH}px;
  }

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
  }
`;

const CONTEXT_STORE_INSTANCE_BY_PANE_POSITION = {
  first: { instanceId: 'first' },
  second: { instanceId: 'second' },
} satisfies Record<PanePosition, { instanceId: PanePosition }>;

type PaneProps = {
  panePosition: PanePosition;
  location: Path;
  isInSplitView: boolean;
  hasListPaneWidth?: boolean;
};

export const Pane = ({
  panePosition,
  location,
  isInSplitView,
  hasListPaneWidth = false,
}: PaneProps) => {
  const store = useStore();

  const focusPane = () => setFocusedPanePosition({ store, panePosition });

  return (
    <StyledPane
      data-has-list-pane-width={hasListPaneWidth}
      onPointerDownCapture={focusPane}
      onFocusCapture={focusPane}
    >
      <ContextStoreComponentInstanceContext.Provider
        value={CONTEXT_STORE_INSTANCE_BY_PANE_POSITION[panePosition]}
      >
        <PaneNavigatorProvider
          panePosition={panePosition}
          isInSplitView={isInSplitView}
        >
          <WorkspaceRoutes
            location={location}
            fallback={<WorkspaceRouteUnavailable />}
          />
        </PaneNavigatorProvider>
      </ContextStoreComponentInstanceContext.Provider>
    </StyledPane>
  );
};
