import { describe, expect, it } from 'vitest';

import { normalizeMessengerProfileLinks } from 'src/logic-functions/utils/normalize-messenger-profile-links.util';

describe('normalizeMessengerProfileLinks', () => {
  it('rewrites m.me, messenger.com and profile.php links as facebook.com links', () => {
    expect(
      normalizeMessengerProfileLinks({
        primaryLinkUrl: 'm.me/Ada',
        primaryLinkLabel: 'Ada',
        secondaryLinks: [
          { url: 'https://www.messenger.com/t/grace.hopper', label: null },
          { url: 'facebook.com/profile.php?id=100012345', label: 'Old' },
        ],
      }),
    ).toEqual({
      primaryLinkUrl: 'https://www.facebook.com/ada',
      primaryLinkLabel: 'Ada',
      secondaryLinks: [
        { url: 'https://www.facebook.com/grace.hopper', label: null },
        { url: 'https://www.facebook.com/100012345', label: 'Old' },
      ],
    });
  });

  it('returns nothing when the links are already normalized or unrelated', () => {
    expect(
      normalizeMessengerProfileLinks({
        primaryLinkUrl: 'https://www.facebook.com/ada',
        secondaryLinks: [{ url: 'https://example.com/some/page' }],
      }),
    ).toBeUndefined();
    expect(normalizeMessengerProfileLinks(null)).toBeUndefined();
    expect(
      normalizeMessengerProfileLinks({
        primaryLinkUrl: '',
        secondaryLinks: [],
      }),
    ).toBeUndefined();
  });
});
