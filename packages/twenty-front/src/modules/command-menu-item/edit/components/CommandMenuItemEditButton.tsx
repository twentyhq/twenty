import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { commandMenuEditTargetSelector } from '@/command-menu-item/edit/states/commandMenuEditTargetSelector';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useNavigateSidePanel } from '@/side-panel/hooks/useNavigateSidePanel';
import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { AnimatedIconCrossfade } from 'twenty-ui/components/layout';
import { IconPencil, IconX } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { useTheme } from 'twenty-ui/theme';

export const CommandMenuItemEditButton = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const pane = useContext(SplitViewPaneContext)?.pane;
  const commandMenuEditTarget = useAtomStateValue(
    commandMenuEditTargetSelector,
  );
  const { navigateSidePanel } = useNavigateSidePanel();
  const { closeSidePanelMenu } = useCloseSidePanelMenu();

  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
  const isCommandMenuEditPageActive =
    isSidePanelOpened &&
    isDefined(commandMenuEditTarget) &&
    (commandMenuEditTarget.pane ?? 'first') === (pane ?? 'first');

  if (!isLayoutCustomizationModeEnabled) {
    return null;
  }

  const handleClick = () => {
    if (isCommandMenuEditPageActive) {
      closeSidePanelMenu();

      return;
    }

    navigateSidePanel({
      page: SidePanelPages.CommandMenuEdit,
      pageTitle: t`Edit actions`,
      pageIcon: IconPencil,
      resetNavigationStack: true,
      commandMenuEditPane: pane,
    });
  };

  return (
    <Button
      startIcon={
        <AnimatedIconCrossfade
          isActive={isCommandMenuEditPageActive}
          activeIcon={<IconX size={theme.icon.size.sm} />}
          inactiveIcon={<IconPencil size={theme.icon.size.sm} />}
        />
      }
      variant="outline"
      size="sm"
      onClick={handleClick}
      aria-expanded={isCommandMenuEditPageActive}
    >
      {t`Edit actions`}
    </Button>
  );
};
