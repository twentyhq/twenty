import { Navigate, useLocation } from 'react-router-dom';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { Pane } from '@/pane-page/components/Pane';
import { PanesLayout } from '@/pane-page/components/PanesLayout';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { splitViewListObjectNamePluralSelector } from '@/pane-page/states/selectors/splitViewListObjectNamePluralSelector';
import { getSplitViewListObjectNamePlural } from '@/pane-page/utils/getSplitViewListObjectNamePlural';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const Panes = () => {
  const location = useLocation();
  const routeObjects = useWorkspaceRouteObjects();
  const canDisplaySplitView = useCanDisplaySplitView();
  const splitViewListObjectNamePlural = useAtomStateValue(
    splitViewListObjectNamePluralSelector,
  );

  const paneRoutes = resolvePaneRoutes({
    routeObjects,
    location,
    canDisplaySplitView,
  });

  if (paneRoutes.type === 'redirect') {
    return <Navigate to={paneRoutes.to} replace />;
  }

  return (
    <PanesLayout
      listObjectNamePlural={
        getSplitViewListObjectNamePlural({ paneRoutes }) ??
        splitViewListObjectNamePlural
      }
      firstPane={
        <Pane panePosition="first" location={paneRoutes.first.location} />
      }
      secondPane={
        paneRoutes.type === 'split' ? (
          <Pane panePosition="second" location={paneRoutes.second.location} />
        ) : null
      }
    />
  );
};
