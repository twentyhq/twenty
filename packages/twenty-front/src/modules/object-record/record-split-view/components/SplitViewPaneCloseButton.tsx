import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconX } from 'twenty-ui/icon';

import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { useIsRecordOpenedInSplitView } from '@/object-record/record-split-view/hooks/useIsRecordOpenedInSplitView';

export const SplitViewPaneCloseButton = () => {
  const { t } = useLingui();
  const splitViewPane = useContext(SplitViewPaneContext);

  const otherPaneLocation =
    splitViewPane?.pane === 'first'
      ? splitViewPane.paneLocations.secondPaneLocation
      : splitViewPane?.paneLocations.firstPaneLocation;

  const otherPaneRecordObjectNameSingular = isDefined(otherPaneLocation)
    ? matchPath(AppPath.RecordShowPage, otherPaneLocation.pathname)?.params
        .objectNameSingular
    : undefined;

  const isOtherPaneRedirectedBackToSplitView = useIsRecordOpenedInSplitView(
    otherPaneRecordObjectNameSingular,
  );

  if (!isDefined(splitViewPane) || isOtherPaneRedirectedBackToSplitView) {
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
