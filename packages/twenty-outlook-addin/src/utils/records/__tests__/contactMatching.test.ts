import { describe, expect, it } from 'vitest';

import { getWebsiteHost } from '../getWebsiteHost';
import { hasEmailAddress } from '../hasEmailAddress';
import { hasWebsiteDomain } from '../hasWebsiteDomain';

describe('hasEmailAddress', () => {
  it('matches a whole primary or additional address, whatever the case', () => {
    expect(
      hasEmailAddress(
        { emails: { primaryEmail: 'BOB@acme.com', additionalEmails: [] } },
        'bob@acme.com',
      ),
    ).toBe(true);
    expect(
      hasEmailAddress(
        {
          emails: {
            primaryEmail: 'robert@acme.com',
            additionalEmails: ['Bob@Acme.com'],
          },
        },
        'bob@acme.com',
      ),
    ).toBe(true);
  });

  it('rejects addresses that only contain the searched one', () => {
    expect(
      hasEmailAddress(
        {
          emails: {
            primaryEmail: 'xbob@acme.com',
            additionalEmails: ['bob@acme.com.br'],
          },
        },
        'bob@acme.com',
      ),
    ).toBe(false);
  });
});

describe('hasWebsiteDomain', () => {
  it.each([
    ['https://www.acme.com/about', true],
    ['acme.com', true],
    ['https://notacme.com', false],
    ['https://acme.com.br', false],
  ])('%s is acme.com: %s', (url, expected) => {
    expect(
      hasWebsiteDomain({ domainName: { primaryLinkUrl: url } }, 'acme.com'),
    ).toBe(expected);
  });

  it('reads hosts from loose URLs', () => {
    expect(getWebsiteHost('WWW.Navy.example')).toBe('navy.example');
    expect(getWebsiteHost('')).toBeNull();
  });
});
