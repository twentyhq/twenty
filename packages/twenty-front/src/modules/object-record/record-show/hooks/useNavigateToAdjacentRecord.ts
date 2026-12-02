import { useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { getAdjacentRecordPath } from '@/object-record/record-show/utils/getAdjacentRecordPath';
import { isDefined } from 'twenty-shared/utils';

import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useNavigateToAdjacentRecord = (objectNameSingular: string) => {
  const navigate = useNavigate();
  const location = useLocation();
  const splitViewPane = useContext(SplitViewPaneContext);
  const workspaceSurface = useWorkspaceSurface();
  const isRoutedSidePanel =
    workspaceSurface.type === 'side-panel' &&
    workspaceSurface.ownsRouteLocation;

  return useStableCallback((targetRecordId: string | undefined) => {
    if (!isDefined(targetRecordId)) {
      return;
    }

    const destinationPath = getAdjacentRecordPath({
      objectNameSingular,
      recordId: targetRecordId,
      location,
    });

    if (isDefined(splitViewPane)) {
      splitViewPane.navigate({ path: destinationPath, shouldStayInPane: true });

      return;
    }

    navigate(
      destinationPath,
      isRoutedSidePanel ? { replace: true } : undefined,
    );
  });
};
