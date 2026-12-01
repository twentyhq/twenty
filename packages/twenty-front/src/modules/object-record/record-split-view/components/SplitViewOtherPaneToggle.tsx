import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconLayoutSidebarRightCollapse,
  IconLayoutSidebarRightExpand,
} from 'twenty-ui/icon';
import { useIsMobile } from 'twenty-ui/utilities';

import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

export const SplitViewOtherPaneToggle = () => {
  const { t } = useLingui();
  const isMobile = useIsMobile();
  const splitViewPane = useContext(SplitViewPaneContext);

  if (!isDefined(splitViewPane) || isMobile) {
    return null;
  }

  const otherPaneLocation =
    splitViewPane.pane === 'first'
      ? splitViewPane.paneLocations.secondPaneLocation
      : splitViewPane.paneLocations.firstPaneLocation;

  const isOtherPaneList = isDefined(
    matchPath(AppPath.RecordIndexPage, otherPaneLocation.pathname),
  );

  const hiddenLabel = isOtherPaneList ? t`Show list` : t`Show record`;
  const shownLabel = isOtherPaneList ? t`Hide list` : t`Hide record`;
  const label = splitViewPane.isOtherPaneHidden ? hiddenLabel : shownLabel;

  const [HiddenIcon, ShownIcon] =
    splitViewPane.pane === 'second'
      ? [IconLayoutSidebarLeftExpand, IconLayoutSidebarLeftCollapse]
      : [IconLayoutSidebarRightExpand, IconLayoutSidebarRightCollapse];
  const Icon = splitViewPane.isOtherPaneHidden ? HiddenIcon : ShownIcon;

  return (
    <LightIconButton
      emphasis="standard"
      size="sm"
      onClick={splitViewPane.toggleOtherPane}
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
