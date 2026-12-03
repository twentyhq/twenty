import { NavigationMenuItemType } from 'twenty-shared/types';

import { isAiChatNavigationMenuTab } from '@/navigation-menu-item/common/utils/isAiChatNavigationMenuTab';

const buildSection = ({
  position,
  builtInSectionKey = null,
  parentId = 'tab-id',
}: {
  position: number;
  builtInSectionKey?: string | null;
  parentId?: string;
}) => ({
  id: `section-${position}`,
  parentId,
  type: NavigationMenuItemType.SECTION,
  position,
  builtInSectionKey,
});

const TAB = {
  id: 'tab-id',
  parentId: null,
  type: NavigationMenuItemType.TAB,
  position: 0,
  builtInSectionKey: null,
};

const isAvailableWithoutInbox = (builtInSectionKey: string) =>
  !['aiChatChannels', 'aiChatDirectMessages'].includes(builtInSectionKey);

describe('isAiChatNavigationMenuTab', () => {
  it('should spot a tab that opens on chats, skipping sections it cannot show', () => {
    expect(
      isAiChatNavigationMenuTab({
        tabId: 'tab-id',
        visibleNavigationMenuItems: [
          TAB,
          buildSection({ position: 0, builtInSectionKey: 'aiChatChannels' }),
          buildSection({ position: 1, builtInSectionKey: 'aiChatRecents' }),
        ],
        navigationMenuItemsWithHidden: [],
        isBuiltInSectionAvailable: isAvailableWithoutInbox,
      }),
    ).toBe(true);
  });

  it('should not treat a tab that starts with other content as a chat tab', () => {
    expect(
      isAiChatNavigationMenuTab({
        tabId: 'tab-id',
        visibleNavigationMenuItems: [
          TAB,
          buildSection({ position: 0 }),
          buildSection({ position: 1, builtInSectionKey: 'aiChatRecents' }),
        ],
        navigationMenuItemsWithHidden: [],
        isBuiltInSectionAvailable: isAvailableWithoutInbox,
      }),
    ).toBe(false);
  });

  it('should only look at the sections of that tab', () => {
    expect(
      isAiChatNavigationMenuTab({
        tabId: 'tab-id',
        visibleNavigationMenuItems: [
          TAB,
          buildSection({
            position: 0,
            builtInSectionKey: 'aiChatRecents',
            parentId: 'other-tab-id',
          }),
        ],
        navigationMenuItemsWithHidden: [],
        isBuiltInSectionAvailable: isAvailableWithoutInbox,
      }),
    ).toBe(false);
  });

  it('should not treat a tab whose first child is a view as a chat tab', () => {
    expect(
      isAiChatNavigationMenuTab({
        tabId: 'tab-id',
        visibleNavigationMenuItems: [
          TAB,
          {
            id: 'view',
            parentId: 'tab-id',
            type: NavigationMenuItemType.VIEW,
            position: 0,
            builtInSectionKey: null,
          },
          buildSection({ position: 1, builtInSectionKey: 'aiChatRecents' }),
        ],
        navigationMenuItemsWithHidden: [],
        isBuiltInSectionAvailable: isAvailableWithoutInbox,
      }),
    ).toBe(false);
  });

  it('should read the sections of a deleted tab from the hidden items', () => {
    expect(
      isAiChatNavigationMenuTab({
        tabId: 'tab-id',
        visibleNavigationMenuItems: [],
        navigationMenuItemsWithHidden: [
          buildSection({ position: 0, builtInSectionKey: 'aiChatRecents' }),
        ],
        isBuiltInSectionAvailable: isAvailableWithoutInbox,
      }),
    ).toBe(true);
  });
});
