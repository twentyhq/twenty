import { NavigationMenuItemException } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.exception';
import { resolveNavigationMenuItemInboxChannelIdOrThrow } from 'src/engine/metadata-modules/navigation-menu-item/utils/resolve-navigation-menu-item-inbox-channel-id-or-throw.util';

describe('resolveNavigationMenuItemInboxChannelIdOrThrow', () => {
  it.each([
    { inboxChannelId: 'channel' },
    { agentChatChannelId: 'channel' },
    { inboxChannelId: 'channel', agentChatChannelId: 'channel' },
  ])('resolves a single channel from %j', (input) => {
    expect(resolveNavigationMenuItemInboxChannelIdOrThrow(input)).toBe(
      'channel',
    );
  });

  it.each(['other-channel', null])(
    'rejects conflicting channel identifiers with %s',
    (agentChatChannelId) => {
      expect(() =>
        resolveNavigationMenuItemInboxChannelIdOrThrow({
          inboxChannelId: 'channel',
          agentChatChannelId,
        }),
      ).toThrow(NavigationMenuItemException);
    },
  );
});
