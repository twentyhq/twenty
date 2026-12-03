import { STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { getHiddenNavigationMenuTabs } from '@/navigation-menu-item/common/utils/getHiddenNavigationMenuTabs';

const buildTab = ({ id, position }: { id: string; position: number }) => ({
  id,
  type: NavigationMenuItemType.TAB,
  parentId: null,
  position,
  universalIdentifier: `${id}-universal-identifier`,
});

describe('getHiddenNavigationMenuTabs', () => {
  it('should list the top-level tabs missing from the sidebar, in their order', () => {
    const visibleTab = buildTab({ id: 'visible-tab', position: 0 });
    const laterHiddenTab = buildTab({ id: 'later-hidden-tab', position: 3 });
    const hiddenTab = buildTab({ id: 'hidden-tab', position: 1 });

    expect(
      getHiddenNavigationMenuTabs({
        workspaceNavigationMenuItemsWithHidden: [
          visibleTab,
          laterHiddenTab,
          hiddenTab,
        ],
        visibleIds: new Set([visibleTab.id]),
      }).map(({ id }) => id),
    ).toEqual([hiddenTab.id, laterHiddenTab.id]);
  });

  it('should leave out Home and anything that is not a top-level tab', () => {
    const homeTab = {
      ...buildTab({ id: 'home-tab', position: 0 }),
      universalIdentifier:
        STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS.homeTab
          .universalIdentifier,
    };
    const section = {
      ...buildTab({ id: 'section', position: 1 }),
      type: NavigationMenuItemType.SECTION,
    };
    const nestedTab = {
      ...buildTab({ id: 'nested-tab', position: 2 }),
      parentId: 'parent-id',
    };

    expect(
      getHiddenNavigationMenuTabs({
        workspaceNavigationMenuItemsWithHidden: [homeTab, section, nestedTab],
        visibleIds: new Set(),
      }),
    ).toEqual([]);
  });
});
