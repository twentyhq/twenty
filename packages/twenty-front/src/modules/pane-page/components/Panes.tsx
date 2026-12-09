import { Navigate, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { Pane } from '@/pane-page/components/Pane';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';

export const Panes = () => {
  const location = useLocation();
  const routeObjects = useWorkspaceRouteObjects();
  const canDisplaySplitView = useCanDisplaySplitView();

  const paneRoutes = resolvePaneRoutes({
    routeObjects,
    location,
    canDisplaySplitView,
  });

  if (paneRoutes.type === 'redirect') {
    return <Navigate to={paneRoutes.to} replace />;
  }

  if (paneRoutes.type === 'single') {
    return <Pane panePosition="first" location={paneRoutes.first.location} />;
  }

  return (
    <>
      <Pane
        panePosition="first"
        location={paneRoutes.first.location}
        hasListPaneWidth={
          paneRoutes.first.routePath === AppPath.RecordIndexPage &&
          paneRoutes.second.routePath === AppPath.RecordShowPage
        }
      />
      <Pane panePosition="second" location={paneRoutes.second.location} />
    </>
  );
};
