import { describe, expect, it } from 'vitest';

import { normalizeInstagramProfileLinks } from 'src/logic-functions/utils/normalize-instagram-profile-links.util';

describe('normalizeInstagramProfileLinks', () => {
  it('rewrites usernames, m.instagram.com and shared links as instagram.com links', () => {
    expect(
      normalizeInstagramProfileLinks({
        primaryLinkUrl: '@Ada.Lovelace',
        primaryLinkLabel: 'Ada',
        secondaryLinks: [
          { url: 'https://m.instagram.com/grace_hopper/', label: null },
          {
            url: 'https://www.instagram.com/alan.turing/?igsh=MWQ1ZGUxMzBkMA==',
            label: 'Shared',
          },
        ],
      }),
    ).toEqual({
      primaryLinkUrl: 'https://www.instagram.com/ada.lovelace',
      primaryLinkLabel: 'Ada',
      secondaryLinks: [
        { url: 'https://www.instagram.com/grace_hopper', label: null },
        { url: 'https://www.instagram.com/alan.turing', label: 'Shared' },
      ],
    });
  });

  it('returns nothing when the links are already normalized or unrelated', () => {
    expect(
      normalizeInstagramProfileLinks({
        primaryLinkUrl: 'https://www.instagram.com/ada',
        secondaryLinks: [{ url: 'https://example.com/some/page' }],
      }),
    ).toBeUndefined();
    expect(normalizeInstagramProfileLinks(null)).toBeUndefined();
    expect(
      normalizeInstagramProfileLinks({
        primaryLinkUrl: '',
        secondaryLinks: [],
      }),
    ).toBeUndefined();
  });
});
