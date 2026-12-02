import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';

import { parseSplitViewRouteFromLocation } from '@/object-record/record-split-view/utils/parseSplitViewRouteFromLocation';

export const useSplitViewRoute = () => {
  const { pathname, search, hash, state } = useLocation();

  return useMemo(
    () => parseSplitViewRouteFromLocation({ pathname, search, hash, state }),
    [pathname, search, hash, state],
  );
};
