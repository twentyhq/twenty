import { getNavigationDrawerTransitionPosition } from '@/navigation/utils/getNavigationDrawerTransitionPosition';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';

describe('getNavigationDrawerTransitionPosition', () => {
  const navigationMenuTabIds = ['sales', 'support'];

  it('places Home first and custom tabs after it, in switcher order', () => {
    expect(
      [null, 'sales', 'support'].map((activeNavigationMenuTabId) =>
        getNavigationDrawerTransitionPosition({
          activeNavigationDrawerTab: NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
          activeNavigationMenuTabId,
          navigationMenuTabIds,
        }),
      ),
    ).toEqual([0, 1, 2]);
  });

  it('places settings after the custom tabs', () => {
    expect(
      getNavigationDrawerTransitionPosition({
        activeNavigationDrawerTab: NAVIGATION_DRAWER_TABS.SETTINGS,
        activeNavigationMenuTabId: null,
        navigationMenuTabIds,
      }),
    ).toBe(3);
  });
});
