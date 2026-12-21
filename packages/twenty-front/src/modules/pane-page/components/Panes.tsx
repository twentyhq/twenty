import { styled } from '@linaria/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { Pane } from '@/pane-page/components/Pane';
import { SplitViewListPaneResizeHandle } from '@/pane-page/components/SplitViewListPaneResizeHandle';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { type PaneSlideState } from '@/pane-page/types/PaneSlideState';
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
  const [slidingPane, setSlidingPane] = useState<{
    position: PanePosition;
    width: number;
  } | null>(null);

  const paneRoutes = resolvePaneRoutes({
    routeObjects,
    location,
    canDisplaySplitView,
  });

  const pushedOutPanePosition = getPushedOutPanePosition({
    isSplitViewDisplayed: paneRoutes.type === 'split',
    isSidePanelOpened,
    focusedPanePosition,
  });

  // The pane keeps the width it had before sliding, so its page never reflows on the way out or back
  useLayoutEffect(() => {
    if (
      !isDefined(pushedOutPanePosition) ||
      slidingPane?.position === pushedOutPanePosition
    ) {
      return;
    }

    const paneElement = Array.from(panesRef.current?.children ?? []).find(
      (element) =>
        element instanceof HTMLElement &&
        element.dataset.panePosition === pushedOutPanePosition,
    );

    if (isDefined(paneElement)) {
      setSlidingPane({
        position: pushedOutPanePosition,
        width: paneElement.getBoundingClientRect().width,
      });
    }
  }, [pushedOutPanePosition, slidingPane]);

  const isSidePanelMoving = isSidePanelOpened || isSidePanelClosing;

  if (isDefined(slidingPane) && !isSidePanelMoving) {
    setSlidingPane(null);
  }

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

  const getPaneSlideState = (
    panePosition: PanePosition,
  ): PaneSlideState | undefined => {
    if (!isDefined(slidingPane) || !isDefined(secondPaneRoute)) {
      return undefined;
    }

    if (slidingPane.position !== panePosition) {
      return 'filling';
    }

    return pushedOutPanePosition === panePosition ? 'out' : 'returning';
  };

  return (
    <StyledPanes ref={panesRef} data-side-panel-moving={isSidePanelMoving}>
      <Pane
        panePosition="first"
        location={paneRoutes.first.location}
        hasListPaneWidth={isDefined(listBesideRecordObjectNamePlural)}
        slideState={getPaneSlideState('first')}
        slidingPaneWidth={slidingPane?.width}
      />
      {isDefined(listBesideRecordObjectNamePlural) &&
        !isDefined(slidingPane) && (
          <SplitViewListPaneResizeHandle
            objectNamePlural={listBesideRecordObjectNamePlural}
            panesRef={panesRef}
          />
        )}
      {isDefined(secondPaneRoute) && (
        <Pane
          panePosition="second"
          location={secondPaneRoute.location}
          slideState={getPaneSlideState('second')}
          slidingPaneWidth={slidingPane?.width}
        />
      )}
    </StyledPanes>
  );
};
