import { NavigationMenuItemType } from 'twenty-shared/types';

import { isNavigationMenuTabContentEmpty } from '@/navigation/utils/isNavigationMenuTabContentEmpty';

const SECTION = {
  id: 'section-id',
  type: NavigationMenuItemType.SECTION,
  builtInSectionKey: null,
};

const item = ({
  id,
  parentId,
  type = NavigationMenuItemType.OBJECT,
  userWorkspaceId = null,
}: {
  id: string;
  parentId: string;
  type?: NavigationMenuItemType;
  userWorkspaceId?: string | null;
}) => ({ id, parentId, type, userWorkspaceId });

const UNREADABLE_IDS = new Set(['hidden-item-id']);

const isTabContentEmpty = ({
  topLevelItems = [],
  sections = [SECTION],
  navigationMenuItems = [],
  isBuiltInSectionAvailable = () => true,
}: Partial<Parameters<typeof isNavigationMenuTabContentEmpty>[0]>) =>
  isNavigationMenuTabContentEmpty({
    topLevelItems,
    sections,
    navigationMenuItems,
    isItemReadable: (navigationMenuItem) =>
      !UNREADABLE_IDS.has(navigationMenuItem.id),
    isBuiltInSectionAvailable,
  });

describe('isNavigationMenuTabContentEmpty', () => {
  it('treats a tab with no item and no section as empty', () => {
    expect(isTabContentEmpty({ sections: [] })).toBe(true);
  });

  it('treats a tab whose section has no readable item as empty', () => {
    expect(
      isTabContentEmpty({
        navigationMenuItems: [
          item({ id: 'hidden-item-id', parentId: 'section-id' }),
        ],
      }),
    ).toBe(true);
  });

  it('treats a folder with no readable child as nothing to show', () => {
    expect(
      isTabContentEmpty({
        navigationMenuItems: [
          item({
            id: 'folder-id',
            parentId: 'section-id',
            type: NavigationMenuItemType.FOLDER,
          }),
          item({ id: 'hidden-item-id', parentId: 'folder-id' }),
        ],
      }),
    ).toBe(true);
  });

  it('keeps a tab with a folder that has a readable child', () => {
    expect(
      isTabContentEmpty({
        navigationMenuItems: [
          item({
            id: 'folder-id',
            parentId: 'section-id',
            type: NavigationMenuItemType.FOLDER,
          }),
          item({ id: 'item-id', parentId: 'folder-id' }),
        ],
      }),
    ).toBe(false);
  });

  it('keeps a tab with a readable item in a section', () => {
    expect(
      isTabContentEmpty({
        navigationMenuItems: [item({ id: 'item-id', parentId: 'section-id' })],
      }),
    ).toBe(false);
  });

  it('keeps a tab with an available built-in section', () => {
    expect(
      isTabContentEmpty({
        sections: [{ ...SECTION, builtInSectionKey: 'favorites' }],
      }),
    ).toBe(false);
  });

  it('ignores a built-in section the person cannot access', () => {
    expect(
      isTabContentEmpty({
        sections: [{ ...SECTION, builtInSectionKey: 'favorites' }],
        isBuiltInSectionAvailable: () => false,
      }),
    ).toBe(true);
  });

  it('keeps a tab with a top-level item', () => {
    expect(
      isTabContentEmpty({ topLevelItems: [{ id: 'item-id' }], sections: [] }),
    ).toBe(false);
  });
});
