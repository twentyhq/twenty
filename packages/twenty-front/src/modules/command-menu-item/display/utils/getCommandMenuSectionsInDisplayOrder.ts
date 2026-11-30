import { COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER } from '@/command-menu-item/constants/CommandMenuItemSectionsInDisplayOrder';
import { type DisplayedCommandMenuItemSection } from '@/command-menu-item/types/DisplayedCommandMenuItemSection';

export const getCommandMenuSectionsInDisplayOrder = ({
  isSettingsPage,
}: {
  isSettingsPage: boolean;
}): DisplayedCommandMenuItemSection[] => {
  if (!isSettingsPage) {
    return [...COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER];
  }

  const sectionsAfterAskAi = COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER.filter(
    (section) => section !== 'ASK_AI',
  );

  return ['ASK_AI', ...sectionsAfterAskAi];
};
