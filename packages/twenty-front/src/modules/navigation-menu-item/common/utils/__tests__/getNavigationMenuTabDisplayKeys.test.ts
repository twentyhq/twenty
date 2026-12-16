import { getNavigationMenuTabDisplayKeys } from '@/navigation-menu-item/common/utils/getNavigationMenuTabDisplayKeys';

const chatsTab = { name: 'Chats', icon: 'IconMessage' };
const DEFAULT_NAMES = ['Chats', 'Discussions'];

describe('getNavigationMenuTabDisplayKeys', () => {
  it('should show an AI chat tab as AI when the inbox is off', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: chatsTab,
        isAiChatTab: true,
        isAiChatInboxEnabled: false,
        aiTabLabel: 'AI',
        chatsTabDefaultNames: DEFAULT_NAMES,
      }),
    ).toEqual({ name: 'AI', iconKey: 'IconMessageCircle' });
  });

  it('should keep an AI chat tab as it is when the inbox is on', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: chatsTab,
        isAiChatTab: true,
        isAiChatInboxEnabled: true,
        aiTabLabel: 'AI',
        chatsTabDefaultNames: DEFAULT_NAMES,
      }),
    ).toEqual({ name: 'Chats', iconKey: 'IconMessage' });
  });

  it('should keep a name and icon the workspace chose', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: { name: 'Assistant', icon: 'IconRobot' },
        isAiChatTab: true,
        isAiChatInboxEnabled: false,
        aiTabLabel: 'AI',
        chatsTabDefaultNames: DEFAULT_NAMES,
      }),
    ).toEqual({ name: 'Assistant', iconKey: 'IconRobot' });
  });

  it('should show a translated default name as AI', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: { ...chatsTab, name: 'Discussions' },
        isAiChatTab: true,
        isAiChatInboxEnabled: false,
        aiTabLabel: 'IA',
        chatsTabDefaultNames: DEFAULT_NAMES,
      }).name,
    ).toBe('IA');
  });

  it('should leave tabs that do not open on chats alone', () => {
    expect(
      getNavigationMenuTabDisplayKeys({
        tab: { name: 'Chats', icon: null },
        isAiChatTab: false,
        isAiChatInboxEnabled: false,
        aiTabLabel: 'AI',
        chatsTabDefaultNames: DEFAULT_NAMES,
      }),
    ).toEqual({ name: 'Chats', iconKey: 'IconLayoutSidebar' });
  });
});
