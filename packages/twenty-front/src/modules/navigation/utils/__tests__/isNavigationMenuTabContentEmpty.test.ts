import { NavigationMenuItemType } from 'twenty-shared/types';

import { isNavigationMenuTabContentEmpty } from '@/navigation/utils/isNavigationMenuTabContentEmpty';

const SECTION = {
  id: 'section-id',
  type: NavigationMenuItemType.SECTION,
  builtInSectionKey: null,
};

describe('isNavigationMenuTabContentEmpty', () => {
  it('treats a tab with no item and no section as empty', () => {
    expect(
      isNavigationMenuTabContentEmpty({
        topLevelItems: [],
        sections: [],
        visibleNavigationMenuItems: [],
      }),
    ).toBe(true);
  });

  it('treats a tab whose sections show nothing as empty', () => {
    expect(
      isNavigationMenuTabContentEmpty({
        topLevelItems: [],
        sections: [SECTION],
        visibleNavigationMenuItems: [{ parentId: 'other-section-id' }],
      }),
    ).toBe(true);
  });

  it('keeps a tab with a visible item in a section', () => {
    expect(
      isNavigationMenuTabContentEmpty({
        topLevelItems: [],
        sections: [SECTION],
        visibleNavigationMenuItems: [{ parentId: 'section-id' }],
      }),
    ).toBe(false);
  });

  it('keeps a tab with a built-in section', () => {
    expect(
      isNavigationMenuTabContentEmpty({
        topLevelItems: [],
        sections: [{ ...SECTION, builtInSectionKey: 'favorites' }],
        visibleNavigationMenuItems: [],
      }),
    ).toBe(false);
  });

  it('keeps a tab with a top-level item', () => {
    expect(
      isNavigationMenuTabContentEmpty({
        topLevelItems: [{ id: 'item-id' }],
        sections: [],
        visibleNavigationMenuItems: [],
      }),
    ).toBe(false);
  });
});
