import { useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useNavigateToAdjacentRecord = (objectNameSingular: string) => {
  const navigate = useNavigate();
  const location = useLocation();
  const splitViewPane = useContext(SplitViewPaneContext);
  const workspaceSurface = useWorkspaceSurface();
  const ownsSidePanelRoute =
    workspaceSurface.type === 'side-panel' &&
    workspaceSurface.ownsRouteLocation;

  return (targetRecordId: string | undefined) => {
    if (!isDefined(targetRecordId)) {
      return;
    }

    const destinationPath = `${getAppPath(
      AppPath.RecordShowPage,
      { objectNameSingular, objectRecordId: targetRecordId },
      { viewId: new URLSearchParams(location.search).get('viewId') },
    )}${location.hash}`;

    if (isDefined(splitViewPane)) {
      splitViewPane.navigate({ path: destinationPath, shouldStayInPane: true });

      return;
    }

    navigate(
      destinationPath,
      ownsSidePanelRoute ? { replace: true } : undefined,
    );
  };
};
