import { COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER } from '@/command-menu-item/constants/CommandMenuItemSectionsInDisplayOrder';

type DisplayedCommandMenuItemSection =
  (typeof COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER)[number];

export const getCommandMenuSectionsInDisplayOrder = ({
  isSettingsPage,
}: {
  isSettingsPage: boolean;
}): DisplayedCommandMenuItemSection[] =>
  isSettingsPage
    ? [
        'ASK_AI',
        ...COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER.filter(
          (section) => section !== 'ASK_AI',
        ),
      ]
    : [...COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER];
