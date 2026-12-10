import { COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER } from '@/command-menu-item/constants/CommandMenuItemSectionsInDisplayOrder';

type DisplayedCommandMenuItemSection =
  (typeof COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER)[number];

export const getCommandMenuItemSectionsInDisplayOrder = ({
  isSettingsPage,
}: {
  isSettingsPage: boolean;
}): readonly DisplayedCommandMenuItemSection[] => {
  if (!isSettingsPage) {
    return COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER;
  }

  return [
    'SETTINGS',
    ...COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER.filter(
      (section) => section !== 'SETTINGS',
    ),
  ];
};
