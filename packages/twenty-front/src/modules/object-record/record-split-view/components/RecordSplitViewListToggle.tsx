import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
} from 'twenty-ui/icon';

import { RecordSplitViewContext } from '@/object-record/record-split-view/contexts/RecordSplitViewContext';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

export const RecordSplitViewListToggle = () => {
  const { t } = useLingui();
  const recordSplitView = useContext(RecordSplitViewContext);

  if (!isDefined(recordSplitView)) {
    return null;
  }

  const label = recordSplitView.isListShown ? t`Hide list` : t`Show list`;
  const Icon = recordSplitView.isListShown
    ? IconLayoutSidebarLeftCollapse
    : IconLayoutSidebarLeftExpand;

  return (
    <LightIconButton
      emphasis="standard"
      size="sm"
      onClick={recordSplitView.toggleList}
      aria-label={label}
      tooltip={label}
      tooltipDelay={TooltipDelay.longDelay}
      tooltipPlace="bottom"
      tooltipOffset={5}
    >
      <Icon />
    </LightIconButton>
  );
};
