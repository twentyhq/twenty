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

  return COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER.flatMap((section) => {
    if (section === 'SETTINGS') {
      return [];
    }

    return section === 'GO_TO' ? ['SETTINGS', 'GO_TO'] : [section];
  });
};
