import { describe, expect, it } from 'vitest';

import { normalizeLinkedinProfileLinks } from 'src/logic-functions/utils/normalize-linkedin-profile-links.util';

describe('normalizeLinkedinProfileLinks', () => {
  it('rewrites country subdomains, queries and subpages as www.linkedin.com/in links', () => {
    expect(
      normalizeLinkedinProfileLinks({
        primaryLinkUrl: 'https://fr.linkedin.com/in/ada-lovelace',
        primaryLinkLabel: 'Ada',
        secondaryLinks: [
          {
            url: 'https://www.linkedin.com/in/grace-hopper?originalSubdomain=us',
            label: null,
          },
          {
            url: 'linkedin.com/in/Alan-Turing/details/experience/',
            label: 'Old',
          },
        ],
      }),
    ).toEqual({
      primaryLinkUrl: 'https://www.linkedin.com/in/ada-lovelace',
      primaryLinkLabel: 'Ada',
      secondaryLinks: [
        { url: 'https://www.linkedin.com/in/grace-hopper', label: null },
        { url: 'https://www.linkedin.com/in/Alan-Turing', label: 'Old' },
      ],
    });
  });

  it('keeps the identifier as typed', () => {
    expect(
      normalizeLinkedinProfileLinks({
        primaryLinkUrl: 'https://de.linkedin.com/in/j%C3%BCrgen',
      }),
    ).toEqual({ primaryLinkUrl: 'https://www.linkedin.com/in/j%C3%BCrgen' });
  });

  it('returns nothing for links Twenty already matches as they are, and unrelated ones', () => {
    expect(
      normalizeLinkedinProfileLinks({
        primaryLinkUrl: 'linkedin.com/in/ada-lovelace/',
        secondaryLinks: [
          { url: 'HTTP://WWW.LINKEDIN.COM/in/grace-hopper#about' },
          { url: 'https://www.linkedin.com/company/twenty' },
          { url: 'https://example.com/some/page' },
        ],
      }),
    ).toBeUndefined();
    expect(normalizeLinkedinProfileLinks(null)).toBeUndefined();
    expect(
      normalizeLinkedinProfileLinks({ primaryLinkUrl: '', secondaryLinks: [] }),
    ).toBeUndefined();
  });
});
