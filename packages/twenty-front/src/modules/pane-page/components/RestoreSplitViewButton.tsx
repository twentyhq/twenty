import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { resolvePath, useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconMinimize } from 'twenty-ui/icon';

import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { getFirstPanePathToRestore } from '@/pane-page/utils/getFirstPanePathToRestore';

export const RestoreSplitViewButton = () => {
  const { t } = useLingui();
  const pane = useContext(PaneContext);
  const location = useLocation();
  const routeObjects = useWorkspaceRouteObjects();
  const canDisplaySplitView = useCanDisplaySplitView();

  const firstPanePathToRestore = getFirstPanePathToRestore(location.state);

  if (
    pane?.panePosition !== 'first' ||
    !canDisplaySplitView ||
    !isDefined(firstPanePathToRestore)
  ) {
    return null;
  }

  const splitViewPath = buildSplitViewPathFromPaneLocations({
    routeObjects,
    firstPaneLocation: resolvePath(firstPanePathToRestore),
    secondPaneLocation: location,
  });

  if (!isDefined(splitViewPath)) {
    return null;
  }

  const backToSplitViewLabel = t`Back to split view`;

  return (
    <IconButton
      size="sm"
      variant="ghost"
      tooltip={backToSplitViewLabel}
      onClick={() => pane.openOutsideSplitView(splitViewPath)}
      aria-label={backToSplitViewLabel}
    >
      <IconMinimize />
    </IconButton>
  );
};
