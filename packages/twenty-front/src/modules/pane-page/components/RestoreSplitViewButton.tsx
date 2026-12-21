import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconMinimize } from 'twenty-ui/icon';

import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { getSplitViewPathToRestore } from '@/pane-page/utils/getSplitViewPathToRestore';

export const RestoreSplitViewButton = () => {
  const { t } = useLingui();
  const pane = useContext(PaneContext);
  const location = useLocation();
  const canDisplaySplitView = useCanDisplaySplitView();

  const splitViewPathToRestore = getSplitViewPathToRestore(location.state);

  if (
    pane?.panePosition !== 'first' ||
    !canDisplaySplitView ||
    !isDefined(splitViewPathToRestore)
  ) {
    return null;
  }

  const backToSplitViewLabel = t`Back to split view`;

  return (
    <IconButton
      size="sm"
      variant="ghost"
      tooltip={backToSplitViewLabel}
      onClick={() => pane.openOutsideSplitView(splitViewPathToRestore)}
      aria-label={backToSplitViewLabel}
    >
      <IconMinimize />
    </IconButton>
  );
};
