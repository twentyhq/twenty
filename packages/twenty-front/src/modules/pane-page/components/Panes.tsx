import { styled } from '@linaria/react';
import { useId, useRef } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { Pane } from '@/pane-page/components/Pane';
import { SplitViewListPaneResizeHandle } from '@/pane-page/components/SplitViewListPaneResizeHandle';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';

const StyledPanes = styled.div`
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;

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
  const firstPaneId = useId();

  const paneRoutes = resolvePaneRoutes({
    routeObjects,
    location,
    canDisplaySplitView,
  });

  if (paneRoutes.type === 'redirect') {
    return <Navigate to={paneRoutes.to} replace />;
  }

  if (paneRoutes.type === 'single') {
    return (
      <StyledPanes ref={panesRef}>
        <Pane
          id={firstPaneId}
          panePosition="first"
          location={paneRoutes.first.location}
        />
      </StyledPanes>
    );
  }

  const listBesideRecordObjectNamePlural =
    paneRoutes.first.routePath === AppPath.RecordIndexPage &&
    paneRoutes.second.routePath === AppPath.RecordShowPage
      ? paneRoutes.first.params.objectNamePlural
      : undefined;

  return (
    <StyledPanes ref={panesRef}>
      <Pane
        id={firstPaneId}
        panePosition="first"
        location={paneRoutes.first.location}
        hasListPaneWidth={isDefined(listBesideRecordObjectNamePlural)}
      />
      {isDefined(listBesideRecordObjectNamePlural) && (
        <SplitViewListPaneResizeHandle
          objectNamePlural={listBesideRecordObjectNamePlural}
          panesRef={panesRef}
          listPaneId={firstPaneId}
        />
      )}
      <Pane panePosition="second" location={paneRoutes.second.location} />
    </StyledPanes>
  );
};
