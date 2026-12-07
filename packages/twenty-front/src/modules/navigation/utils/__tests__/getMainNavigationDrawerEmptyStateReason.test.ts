import { NavigationMenuItemType } from 'twenty-shared/types';

import { getMainNavigationDrawerEmptyStateReason } from '@/navigation/utils/getMainNavigationDrawerEmptyStateReason';

const TAB_ID = 'tab-id';

describe('getMainNavigationDrawerEmptyStateReason', () => {
  it('reports a hidden tab when every tab is hidden', () => {
    expect(
      getMainNavigationDrawerEmptyStateReason({
        isEveryTabHidden: true,
        activeNavigationMenuTabId: null,
        workspaceNavigationMenuItemsBeforeRules: [],
      }),
    ).toBe('hidden-tab');
  });

  it('reports an empty tab when the tab has nothing before rules', () => {
    expect(
      getMainNavigationDrawerEmptyStateReason({
        isEveryTabHidden: false,
        activeNavigationMenuTabId: TAB_ID,
        workspaceNavigationMenuItemsBeforeRules: [
          {
            id: 'empty-section-id',
            parentId: TAB_ID,
            type: NavigationMenuItemType.SECTION,
          },
        ],
      }),
    ).toBe('empty-tab');
  });

  it('reports a hidden tab when rules hide the items of its sections', () => {
    expect(
      getMainNavigationDrawerEmptyStateReason({
        isEveryTabHidden: false,
        activeNavigationMenuTabId: TAB_ID,
        workspaceNavigationMenuItemsBeforeRules: [
          {
            id: 'section-id',
            parentId: TAB_ID,
            type: NavigationMenuItemType.SECTION,
          },
          {
            id: 'view-id',
            parentId: 'section-id',
            type: NavigationMenuItemType.VIEW,
          },
        ],
      }),
    ).toBe('hidden-tab');
  });

  it('reports a hidden tab when rules hide its built-in section', () => {
    expect(
      getMainNavigationDrawerEmptyStateReason({
        isEveryTabHidden: false,
        activeNavigationMenuTabId: TAB_ID,
        workspaceNavigationMenuItemsBeforeRules: [
          {
            id: 'favorites-section-id',
            parentId: TAB_ID,
            type: NavigationMenuItemType.SECTION,
            builtInSectionKey: 'favorites',
          },
        ],
      }),
    ).toBe('hidden-tab');
  });

  it('reports a hidden tab when rules hide its top-level items', () => {
    expect(
      getMainNavigationDrawerEmptyStateReason({
        isEveryTabHidden: false,
        activeNavigationMenuTabId: TAB_ID,
        workspaceNavigationMenuItemsBeforeRules: [
          {
            id: 'link-id',
            parentId: TAB_ID,
            type: NavigationMenuItemType.LINK,
          },
        ],
      }),
    ).toBe('hidden-tab');
  });
});
