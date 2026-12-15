export const RESERVED_SETTINGS_MENU_ITEM_TITLES = [
  'General',
  'Overview',
] as const;

export const isReservedSettingsMenuItemTitle = (title: string): boolean =>
  RESERVED_SETTINGS_MENU_ITEM_TITLES.some(
    (reservedTitle) =>
      reservedTitle.toLowerCase() === title.trim().toLowerCase(),
  );
