import { NavigationMenuItemType } from 'twenty-shared/types';

import { isNavigationMenuItemPlacementAllowedForSettingsSection } from '@/navigation-menu-item/common/utils/isNavigationMenuItemPlacementAllowedForSettingsSection';

const ITEMS = [
  { id: 'settings-section', builtInSectionKey: 'settings' },
  { id: 'custom-section', builtInSectionKey: null },
];

const SETTINGS_PAGE = {
  type: NavigationMenuItemType.NATIVE_PAGE,
  nativePageKey: 'settingsMembers',
};

const WORKFLOWS_PAGE = {
  type: NavigationMenuItemType.NATIVE_PAGE,
  nativePageKey: 'workflows',
};

const LINK = { type: NavigationMenuItemType.LINK, nativePageKey: null };

describe('isNavigationMenuItemPlacementAllowedForSettingsSection', () => {
  it('should keep settings pages inside the settings section', () => {
    expect(
      isNavigationMenuItemPlacementAllowedForSettingsSection({
        item: SETTINGS_PAGE,
        destinationParentId: 'settings-section',
        items: ITEMS,
      }),
    ).toBe(true);
    expect(
      isNavigationMenuItemPlacementAllowedForSettingsSection({
        item: SETTINGS_PAGE,
        destinationParentId: 'custom-section',
        items: ITEMS,
      }),
    ).toBe(false);
    expect(
      isNavigationMenuItemPlacementAllowedForSettingsSection({
        item: SETTINGS_PAGE,
        destinationParentId: null,
        items: ITEMS,
      }),
    ).toBe(false);
  });

  it('should keep non-settings native pages out of the settings section', () => {
    expect(
      isNavigationMenuItemPlacementAllowedForSettingsSection({
        item: WORKFLOWS_PAGE,
        destinationParentId: 'settings-section',
        items: ITEMS,
      }),
    ).toBe(false);
    expect(
      isNavigationMenuItemPlacementAllowedForSettingsSection({
        item: WORKFLOWS_PAGE,
        destinationParentId: 'custom-section',
        items: ITEMS,
      }),
    ).toBe(true);
  });

  it('should keep other items out of the settings section', () => {
    expect(
      isNavigationMenuItemPlacementAllowedForSettingsSection({
        item: LINK,
        destinationParentId: 'settings-section',
        items: ITEMS,
      }),
    ).toBe(false);
    expect(
      isNavigationMenuItemPlacementAllowedForSettingsSection({
        item: LINK,
        destinationParentId: 'custom-section',
        items: ITEMS,
      }),
    ).toBe(true);
  });
});
