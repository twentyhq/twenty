import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { IconButton } from 'twenty-ui/components/input';
import { IconX } from 'twenty-ui/icon';

import { PaneContext } from '@/pane-page/contexts/PaneContext';

export const SecondPaneCloseButton = () => {
  const { t } = useLingui();
  const pane = useContext(PaneContext);

  if (pane?.panePosition !== 'second') {
    return null;
  }

  const closeSplitViewLabel = t`Close split view`;

  return (
    <IconButton
      tooltip={closeSplitViewLabel}
      size="sm"
      variant="outline"
      onClick={pane.closeSecondPane}
      aria-label={closeSplitViewLabel}
    >
      <IconX />
    </IconButton>
  );
};
