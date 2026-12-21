import { useContext } from 'react';
import { createPath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { PaneContext } from '@/pane-page/contexts/PaneContext';

export const useOpenPaneInFullPage = () => {
  const pane = useContext(PaneContext);

  return () => {
    const location = pane?.getLocation();

    if (isDefined(pane) && isDefined(location)) {
      pane.openOutsideSplitView(createPath(location));
    }
  };
};
