import { type COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER } from '@/command-menu-item/constants/CommandMenuItemSectionsInDisplayOrder';

export type DisplayedCommandMenuItemSection =
  (typeof COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER)[number];
