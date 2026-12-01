import { buildDirectMessagesNavigationMenuSectionToCreate } from 'src/database/commands/upgrade-version-command/2-66/utils/build-direct-messages-navigation-menu-section-to-create.util';
import { STANDARD_NAVIGATION_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-navigation-menu-item.constant';

type NavigationMenuItemFixture = Parameters<
  typeof buildDirectMessagesNavigationMenuSectionToCreate
>[0]['navigationMenuItems'][number];

const buildItem = (
  overrides: Partial<NavigationMenuItemFixture>,
): NavigationMenuItemFixture => ({
  id: 'item',
  universalIdentifier: 'item',
  userWorkspaceId: null,
  parentId: null,
  position: 0,
  builtInSectionKey: null,
  ...overrides,
});

const chatsTab = buildItem({ id: 'chats-tab', universalIdentifier: 'chats' });

const build = (navigationMenuItems: NavigationMenuItemFixture[]) =>
  buildDirectMessagesNavigationMenuSectionToCreate({
    navigationMenuItems,
    generateId: () => 'new-id',
    twentyStandardApplicationId: 'standard-app',
    workspaceId: 'workspace',
    now: '2026-11-30T00:00:00.000Z',
  });

describe('buildDirectMessagesNavigationMenuSectionToCreate', () => {
  it('should add Direct messages between Channels and the next section of its parent', () => {
    expect(
      build([
        chatsTab,
        buildItem({
          id: 'channels',
          parentId: 'chats-tab',
          builtInSectionKey: 'aiChatChannels',
          position: 1,
        }),
        buildItem({
          id: 'recents',
          parentId: 'chats-tab',
          builtInSectionKey: 'aiChatRecents',
          position: 2,
        }),
        buildItem({ id: 'home-root', parentId: null, position: 1.2 }),
      ]),
    ).toMatchObject({
      id: 'new-id',
      universalIdentifier:
        STANDARD_NAVIGATION_MENU_ITEMS.chatsTabDirectMessages
          .universalIdentifier,
      builtInSectionKey: 'aiChatDirectMessages',
      parentId: 'chats-tab',
      parentUniversalIdentifier: 'chats',
      position: 1.5,
      userWorkspaceId: null,
    });
  });

  it('should add Direct messages after Channels when Channels is the last item, even at the Home root', () => {
    expect(
      build([
        buildItem({
          id: 'channels',
          builtInSectionKey: 'aiChatChannels',
          position: 4,
        }),
      ]),
    ).toMatchObject({
      parentId: null,
      parentUniversalIdentifier: null,
      position: 5,
    });
  });

  it('should not add Direct messages when the workspace already has one', () => {
    expect(
      build([
        buildItem({ id: 'channels', builtInSectionKey: 'aiChatChannels' }),
        buildItem({
          id: 'dms',
          builtInSectionKey: 'aiChatDirectMessages',
          position: 3,
        }),
      ]),
    ).toBeNull();
  });

  it('should not add Direct messages when the workspace has no Channels section', () => {
    expect(
      build([
        buildItem({
          id: 'member-channels',
          userWorkspaceId: 'member',
          builtInSectionKey: 'aiChatChannels',
        }),
      ]),
    ).toBeNull();
  });
});
