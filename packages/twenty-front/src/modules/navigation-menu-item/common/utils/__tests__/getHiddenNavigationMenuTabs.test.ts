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
  it('should keep the hidden top-level tabs, in their order', () => {
    const laterTab = buildTab({ id: 'later-tab', position: 3 });
    const firstTab = buildTab({ id: 'first-tab', position: 1 });

    expect(
      getHiddenNavigationMenuTabs([laterTab, firstTab]).map(({ id }) => id),
    ).toEqual([firstTab.id, laterTab.id]);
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

    expect(getHiddenNavigationMenuTabs([homeTab, section, nestedTab])).toEqual(
      [],
    );
  });
});
