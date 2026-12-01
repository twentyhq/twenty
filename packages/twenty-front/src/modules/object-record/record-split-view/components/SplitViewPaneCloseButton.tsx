import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconX } from 'twenty-ui/icon';

import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';

export const SplitViewPaneCloseButton = () => {
  const { t } = useLingui();
  const splitViewPane = useContext(SplitViewPaneContext);

  if (!isDefined(splitViewPane)) {
    return null;
  }

  return (
    <IconButton
      size="sm"
      variant="outline"
      onClick={splitViewPane.closePane}
      aria-label={t`Close`}
    >
      <IconX />
    </IconButton>
  );
};
