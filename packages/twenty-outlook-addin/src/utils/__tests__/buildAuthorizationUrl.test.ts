import { describe, expect, it } from 'vitest';

import { buildAuthorizationUrl } from '../buildAuthorizationUrl';

describe('buildAuthorizationUrl', () => {
  it('keeps existing parameters such as iss and adds the PKCE request', () => {
    const url = new URL(
      buildAuthorizationUrl({
        authorizationEndpoint:
          'https://app.twenty.com/authorize?iss=https%3A%2F%2Fapi.twenty.com',
        clientId: 'client-id',
        redirectUri: 'https://addin.example.com/auth-callback.html',
        codeChallenge: 'challenge',
        state: 'state',
      }),
    );

    expect(Object.fromEntries(url.searchParams)).toEqual({
      iss: 'https://api.twenty.com',
      client_id: 'client-id',
      response_type: 'code',
      redirect_uri: 'https://addin.example.com/auth-callback.html',
      scope: 'api profile',
      state: 'state',
      code_challenge: 'challenge',
      code_challenge_method: 'S256',
    });
  });
});
