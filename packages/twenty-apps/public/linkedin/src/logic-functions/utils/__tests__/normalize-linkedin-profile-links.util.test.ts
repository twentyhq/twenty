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

  it('decodes the identifier, as Unipile returns it', () => {
    expect(
      normalizeLinkedinProfileLinks({
        primaryLinkUrl: 'https://de.linkedin.com/in/j%C3%BCrgen',
        secondaryLinks: [
          { url: 'linkedin.com/in/j%C3%BCrgen-m%C3%BCller/' },
          { url: 'https://www.linkedin.com/in/ju\u0308rgen' },
        ],
      }),
    ).toEqual({
      primaryLinkUrl: 'https://www.linkedin.com/in/j\u00fcrgen',
      secondaryLinks: [
        { url: 'https://www.linkedin.com/in/j\u00fcrgen-m\u00fcller' },
        { url: 'https://www.linkedin.com/in/j\u00fcrgen' },
      ],
    });
  });

  it('keeps an identifier whose decoded form would change where the link points', () => {
    expect(
      normalizeLinkedinProfileLinks({
        primaryLinkUrl: 'https://www.linkedin.com/in/ada%3Flovelace',
      }),
    ).toBeUndefined();
  });

  it('returns nothing for links Twenty already matches as they are, and unrelated ones', () => {
    expect(
      normalizeLinkedinProfileLinks({
        primaryLinkUrl: 'linkedin.com/in/ada-lovelace/',
        secondaryLinks: [
          { url: 'https://www.linkedin.com/in/j\u00fcrgen' },
          { url: 'HTTP://WWW.LINKEDIN.COM/in/grace-hopper#about' },
          { url: 'https://www.linkedin.com/company/twenty' },
          { url: 'https://example.com/archive/linkedin.com/in/ada' },
          { url: 'https://linkedin.com.example.com/in/ada' },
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
