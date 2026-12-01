import { describe, expect, it } from 'vitest';

import { getAuthCallbackUrl, getAuthStartUrl } from '../getAuthDialogUrls';

const origin = 'https://localhost:3030';

describe('getAuthDialogUrls', () => {
  it('points the callback at the add-in page', () => {
    expect(getAuthCallbackUrl(origin)).toBe(
      'https://localhost:3030/auth-callback.html',
    );
  });

  it('passes what auth-start.html reads', () => {
    const url = new URL(
      getAuthStartUrl({
        origin,
        issuer: 'https://acme.twenty.com',
        clientId: 'client-id',
        codeChallenge: 'challenge',
        state: 'state',
      }),
    );

    expect(url.origin + url.pathname).toBe(
      'https://localhost:3030/auth-start.html',
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      issuer: 'https://acme.twenty.com',
      clientId: 'client-id',
      codeChallenge: 'challenge',
      state: 'state',
    });
  });
});
