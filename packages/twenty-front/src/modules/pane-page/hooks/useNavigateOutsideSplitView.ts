import { useContext } from 'react';
import { type To } from 'react-router-dom';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { PaneContext } from '@/pane-page/contexts/PaneContext';

export const useNavigateOutsideSplitView = () => {
  const pane = useContext(PaneContext);
  const appNavigator = useContext(AppNavigatorContext);

  return (to: To) => {
    if (isDefined(pane)) {
      pane.openOutsideSplitView({ to });

      return;
    }

    assertIsDefinedOrThrow(appNavigator);

    appNavigator.push(to);
  };
};
