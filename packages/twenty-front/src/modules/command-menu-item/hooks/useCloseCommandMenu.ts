import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { getCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getCommandMenuDropdownIdFromCommandMenuId';
import { getSidePanelCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getSidePanelCommandMenuDropdownIdFromCommandMenuId';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useAvailableComponentInstanceId } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceId';
import { useContext } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

export const useCloseCommandMenu = ({
  closeSidePanelOnShowPageOptionsExecution = false,
  closeSidePanelOnCommandMenuListExecution = true,
}: {
  closeSidePanelOnShowPageOptionsExecution?: boolean;
  closeSidePanelOnCommandMenuListExecution?: boolean;
} = {}) => {
  const { containerType } = useContext(CommandMenuContext);

  const { closeSidePanelMenu } = useSidePanelMenu();

  const { closeDropdown } = useCloseDropdown();

  const commandMenuId = useAvailableComponentInstanceId(
    CommandMenuComponentInstanceContext,
  );

  const isDropdownContainer =
    containerType === CommandMenuItemContainerType.IndexPageDropdown ||
    containerType === CommandMenuItemContainerType.CommandMenuShowPageDropdown;

  if (isDropdownContainer && !isDefined(commandMenuId)) {
    throw new Error(
      doNotTranslate(
        'Instance id is not provided and cannot be found in context.',
      ),
    );
  }

  const dropdownId = !isDefined(commandMenuId)
    ? null
    : containerType === CommandMenuItemContainerType.CommandMenuShowPageDropdown
      ? getSidePanelCommandMenuDropdownIdFromCommandMenuId(commandMenuId)
      : getCommandMenuDropdownIdFromCommandMenuId(commandMenuId);

  const closeCommandMenu = () => {
    if (containerType === CommandMenuItemContainerType.CommandMenuList) {
      if (!closeSidePanelOnCommandMenuListExecution) {
        return;
      }
      closeSidePanelMenu();
    }

    if (isDropdownContainer && isDefined(dropdownId)) {
      closeDropdown(dropdownId);
    }

    if (
      containerType ===
        CommandMenuItemContainerType.CommandMenuShowPageDropdown &&
      closeSidePanelOnShowPageOptionsExecution
    ) {
      closeSidePanelMenu();
    }
  };

  return { closeCommandMenu };
};
