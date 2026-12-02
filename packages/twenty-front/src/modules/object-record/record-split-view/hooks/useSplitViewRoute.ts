import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';

import { getSplitViewRouteFromLocation } from '@/object-record/record-split-view/utils/getSplitViewRouteFromLocation';

export const useSplitViewRoute = () => {
  const { pathname, search, hash, state } = useLocation();

  return useMemo(
    () => getSplitViewRouteFromLocation({ pathname, search, hash, state }),
    [pathname, search, hash, state],
  );
};
