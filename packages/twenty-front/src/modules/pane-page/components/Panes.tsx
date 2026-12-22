import { Navigate, useLocation } from 'react-router-dom';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { Pane } from '@/pane-page/components/Pane';
import { PanesLayout } from '@/pane-page/components/PanesLayout';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { outgoingPaneLocationSelector } from '@/pane-page/states/selectors/outgoingPaneLocationSelector';
import { splitViewOriginListObjectNamePluralSelector } from '@/pane-page/states/selectors/splitViewOriginListObjectNamePluralSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const Panes = () => {
  const location = useLocation();
  const outgoingPaneLocation = useAtomStateValue(outgoingPaneLocationSelector);
  const routeObjects = useWorkspaceRouteObjects();
  const canDisplaySplitView = useCanDisplaySplitView();
  const splitViewOriginListObjectNamePlural = useAtomStateValue(
    splitViewOriginListObjectNamePluralSelector,
  );

  const paneRoutes = resolvePaneRoutes({
    routeObjects,
    location: outgoingPaneLocation ?? location,
    canDisplaySplitView,
  });

  if (paneRoutes.type === 'redirect') {
    return <Navigate to={paneRoutes.to} replace />;
  }

  return (
    <PanesLayout
      splitViewOriginListObjectNamePlural={
        paneRoutes.type === 'split'
          ? (paneRoutes.first.params.objectNamePlural ??
            splitViewOriginListObjectNamePlural)
          : undefined
      }
      firstPane={
        <Pane
          panePosition="first"
          location={paneRoutes.first.location}
          isSplitViewDisplayed={paneRoutes.type === 'split'}
        />
      }
      secondPane={
        paneRoutes.type === 'split' ? (
          <Pane
            panePosition="second"
            location={paneRoutes.second.location}
            isSplitViewDisplayed
          />
        ) : null
      }
    />
  );
};
