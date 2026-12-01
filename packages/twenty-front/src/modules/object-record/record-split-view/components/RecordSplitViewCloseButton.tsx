import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconX } from 'twenty-ui/icon';

import { RecordSplitViewContext } from '@/object-record/record-split-view/contexts/RecordSplitViewContext';

export const RecordSplitViewCloseButton = () => {
  const { t } = useLingui();
  const recordSplitView = useContext(RecordSplitViewContext);

  if (!isDefined(recordSplitView)) {
    return null;
  }

  return (
    <IconButton
      size="sm"
      variant="outline"
      onClick={recordSplitView.closeRecord}
      aria-label={t`Close`}
    >
      <IconX />
    </IconButton>
  );
};
