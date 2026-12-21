import { Navigate, useLocation } from 'react-router-dom';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { Pane } from '@/pane-page/components/Pane';
import { PanesLayout } from '@/pane-page/components/PanesLayout';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { splitViewOriginListObjectNamePluralSelector } from '@/pane-page/states/selectors/splitViewOriginListObjectNamePluralSelector';
import { getPushedOutPanePosition } from '@/pane-page/utils/getPushedOutPanePosition';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const Panes = () => {
  const location = useLocation();
  const routeObjects = useWorkspaceRouteObjects();
  const canDisplaySplitView = useCanDisplaySplitView();
  const splitViewOriginListObjectNamePlural = useAtomStateValue(
    splitViewOriginListObjectNamePluralSelector,
  );
  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
  const focusedPanePosition = useAtomStateValue(focusedPanePositionState);

  const paneRoutes = resolvePaneRoutes({
    routeObjects,
    location,
    canDisplaySplitView,
  });

  if (paneRoutes.type === 'redirect') {
    return <Navigate to={paneRoutes.to} replace />;
  }

  const pushedOutPanePosition = getPushedOutPanePosition({
    isSplitViewDisplayed: paneRoutes.type === 'split',
    isSidePanelOpened,
    focusedPanePosition,
  });

  return (
    <PanesLayout
      pushedOutPanePosition={pushedOutPanePosition}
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
          isPushedOut={pushedOutPanePosition === 'first'}
          isFramed={
            paneRoutes.type === 'split' && pushedOutPanePosition !== 'second'
          }
        />
      }
      secondPane={
        paneRoutes.type === 'split' ? (
          <Pane
            panePosition="second"
            location={paneRoutes.second.location}
            isPushedOut={pushedOutPanePosition === 'second'}
            isFramed={pushedOutPanePosition !== 'first'}
          />
        ) : null
      }
    />
  );
};
