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

  it('places AI chat and settings after the custom tabs', () => {
    expect(
      [
        NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY,
        NAVIGATION_DRAWER_TABS.SETTINGS,
      ].map((activeNavigationDrawerTab) =>
        getNavigationDrawerTransitionPosition({
          activeNavigationDrawerTab,
          activeNavigationMenuTabId: null,
          navigationMenuTabIds,
        }),
      ),
    ).toEqual([3, 4]);
  });
});
