import { styled } from '@linaria/react';
import { useId, useRef } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { Pane } from '@/pane-page/components/Pane';
import { SplitViewListPaneResizeHandle } from '@/pane-page/components/SplitViewListPaneResizeHandle';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewListPaneWidthConstraints';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE } from '@/pane-page/constants/SplitViewListPaneWidthCssVariable';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';

const StyledPanes = styled.div`
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;

  &[data-has-list-pane-width='true'] > :first-child {
    flex: 0 0
      var(
        ${SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE},
        ${SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.default}px
      );
  }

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

  const secondPaneRoute =
    paneRoutes.type === 'split' ? paneRoutes.second : undefined;

  const listBesideRecordObjectNamePlural =
    paneRoutes.first.routePath === AppPath.RecordIndexPage &&
    secondPaneRoute?.routePath === AppPath.RecordShowPage
      ? paneRoutes.first.params.objectNamePlural
      : undefined;

  return (
    <StyledPanes
      ref={panesRef}
      data-has-list-pane-width={isDefined(listBesideRecordObjectNamePlural)}
    >
      <Pane
        id={firstPaneId}
        panePosition="first"
        location={paneRoutes.first.location}
      />
      {isDefined(listBesideRecordObjectNamePlural) && (
        <SplitViewListPaneResizeHandle
          objectNamePlural={listBesideRecordObjectNamePlural}
          panesRef={panesRef}
          listPaneId={firstPaneId}
        />
      )}
      {isDefined(secondPaneRoute) && (
        <Pane panePosition="second" location={secondPaneRoute.location} />
      )}
    </StyledPanes>
  );
};
