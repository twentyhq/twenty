import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { IconButton } from 'twenty-ui/components/input';
import { IconX } from 'twenty-ui/icon';

import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';

export const SplitViewPaneCloseButton = () => {
  const { t } = useLingui();
  const splitViewPane = useContext(SplitViewPaneContext);

  if (splitViewPane?.pane !== 'second') {
    return null;
  }

  return (
    <IconButton
      size="sm"
      variant="outline"
      onClick={splitViewPane.closeSecondPane}
      aria-label={t`Close`}
    >
      <IconX />
    </IconButton>
  );
};
