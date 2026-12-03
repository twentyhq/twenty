import { STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';

import { getNavigationMenuTabDisplayKeys } from '@/navigation-menu-item/common/utils/getNavigationMenuTabDisplayKeys';

const chatsTab = {
  name: 'Chats',
  icon: 'IconMessage',
  universalIdentifier:
    STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS.chatsTab
      .universalIdentifier,
};

describe('getNavigationMenuTabDisplayKeys', () => {
  it('should show the Chats tab as AI when the inbox is off', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: chatsTab,
        isAiChatInboxEnabled: false,
        aiTabLabel: 'AI',
        chatsTabDefaultNames: ['Chats', 'Discussions'],
      }),
    ).toEqual({ name: 'AI', iconKey: 'IconMessageCircle' });
  });

  it('should keep the Chats tab as it is when the inbox is on', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: chatsTab,
        isAiChatInboxEnabled: true,
        aiTabLabel: 'AI',
        chatsTabDefaultNames: ['Chats', 'Discussions'],
      }),
    ).toEqual({ name: 'Chats', iconKey: 'IconMessage' });
  });

  it('should keep a name and icon the workspace chose', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: { ...chatsTab, name: 'Assistant', icon: 'IconRobot' },
        isAiChatInboxEnabled: false,
        aiTabLabel: 'AI',
        chatsTabDefaultNames: ['Chats', 'Discussions'],
      }),
    ).toEqual({ name: 'Assistant', iconKey: 'IconRobot' });
  });

  it('should leave other tabs alone', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: { name: 'Chats', icon: null, universalIdentifier: 'other' },
        isAiChatInboxEnabled: false,
        aiTabLabel: 'AI',
        chatsTabDefaultNames: ['Chats', 'Discussions'],
      }),
    ).toEqual({ name: 'Chats', iconKey: 'IconLayoutSidebar' });
  });

  it('should show a translated default Chats tab as AI when the inbox is off', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: { ...chatsTab, name: 'Discussions' },
        isAiChatInboxEnabled: false,
        aiTabLabel: 'IA',
        chatsTabDefaultNames: ['Chats', 'Discussions'],
      }).name,
    ).toBe('IA');
  });
});
