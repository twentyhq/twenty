import { describe, expect, it } from 'vitest';

import { hasEmailAddress } from '../hasEmailAddress';
import { hasWebsiteDomain } from '../hasWebsiteDomain';

describe('hasEmailAddress', () => {
  it('matches a whole primary or additional address, whatever the case', () => {
    expect(
      hasEmailAddress({
        record: {
          emails: { primaryEmail: 'BOB@acme.com', additionalEmails: [] },
        },
        emailAddress: 'bob@acme.com',
      }),
    ).toBe(true);
    expect(
      hasEmailAddress({
        record: {
          emails: {
            primaryEmail: 'robert@acme.com',
            additionalEmails: ['Bob@Acme.com'],
          },
        },
        emailAddress: 'bob@acme.com',
      }),
    ).toBe(true);
  });

  it('rejects addresses that only contain the searched one', () => {
    expect(
      hasEmailAddress({
        record: {
          emails: {
            primaryEmail: 'xbob@acme.com',
            additionalEmails: ['bob@acme.com.br'],
          },
        },
        emailAddress: 'bob@acme.com',
      }),
    ).toBe(false);
  });
});

describe('hasWebsiteDomain', () => {
  it.each([
    ['https://www.acme.com/about', true],
    ['acme.com', true],
    ['WWW.Acme.com.', true],
    ['', false],
    ['https://notacme.com', false],
    ['https://acme.com.br', false],
  ])('%s is acme.com: %s', (url, expected) => {
    expect(
      hasWebsiteDomain({
        record: { domainName: { primaryLinkUrl: url } },
        domain: 'acme.com',
      }),
    ).toBe(expected);
  });
});
