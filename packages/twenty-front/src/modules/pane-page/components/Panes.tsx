import { styled } from '@linaria/react';
import { useRef } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { Pane } from '@/pane-page/components/Pane';
import { SplitViewListPaneResizeHandle } from '@/pane-page/components/SplitViewListPaneResizeHandle';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { getPushedOutPanePosition } from '@/pane-page/utils/getPushedOutPanePosition';
import { isSidePanelClosingState } from '@/side-panel/states/isSidePanelClosingState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledPanes = styled.div`
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;
  overflow-x: clip;

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
    overflow: visible;
  }
`;

export const Panes = () => {
  const location = useLocation();
  const routeObjects = useWorkspaceRouteObjects();
  const canDisplaySplitView = useCanDisplaySplitView();
  const panesRef = useRef<HTMLDivElement>(null);
  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
  const isSidePanelClosing = useAtomStateValue(isSidePanelClosingState);
  const focusedPanePosition = useAtomStateValue(focusedPanePositionState);

  const paneRoutes = resolvePaneRoutes({
    routeObjects,
    location,
    canDisplaySplitView,
  });

  if (paneRoutes.type === 'redirect') {
    return <Navigate to={paneRoutes.to} replace />;
  }

  const secondPaneRoute =
    paneRoutes.type === 'split' ? paneRoutes.second : undefined;

  const listBesideRecordObjectNamePlural =
    paneRoutes.first.routePath === AppPath.RecordIndexPage &&
    secondPaneRoute?.routePath === AppPath.RecordShowPage
      ? paneRoutes.first.params.objectNamePlural
      : undefined;

  const pushedOutPanePosition = getPushedOutPanePosition({
    isSplitViewDisplayed: isDefined(secondPaneRoute),
    isSidePanelOpened,
    focusedPanePosition,
  });

  return (
    <StyledPanes
      ref={panesRef}
      data-side-panel-moving={isSidePanelOpened || isSidePanelClosing}
    >
      <Pane
        panePosition="first"
        location={paneRoutes.first.location}
        hasListPaneWidth={isDefined(listBesideRecordObjectNamePlural)}
        isPushedOut={pushedOutPanePosition === 'first'}
        isOtherPanePushedOut={pushedOutPanePosition === 'second'}
      />
      {isDefined(listBesideRecordObjectNamePlural) &&
        !isDefined(pushedOutPanePosition) && (
          <SplitViewListPaneResizeHandle
            objectNamePlural={listBesideRecordObjectNamePlural}
            panesRef={panesRef}
          />
        )}
      {isDefined(secondPaneRoute) && (
        <Pane
          panePosition="second"
          location={secondPaneRoute.location}
          isPushedOut={pushedOutPanePosition === 'second'}
        />
      )}
    </StyledPanes>
  );
};
