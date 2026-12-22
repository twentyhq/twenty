import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { splitViewExitState } from '@/views/view-settings/states/splitViewExitState';

export const SplitViewExitEffect = () => {
  const location = useLocation();
  const [splitViewExit, setSplitViewExit] = useAtomState(splitViewExitState);

  useEffect(() => {
    if (
      !isDefined(splitViewExit) ||
      isDefined(parseSplitViewPaneLocationsFromPath(location))
    ) {
      return;
    }

    setSplitViewExit(null);
    splitViewExit.onExit();
  }, [location, setSplitViewExit, splitViewExit]);

  return null;
};
