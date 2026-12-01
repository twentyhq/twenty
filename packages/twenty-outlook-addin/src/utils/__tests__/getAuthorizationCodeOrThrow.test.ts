import { describe, expect, it } from 'vitest';

import { type OAuthDiscovery } from '../../types/OAuthDiscovery';
import { getAuthorizationCodeOrThrow } from '../getAuthorizationCodeOrThrow';
import { parseAuthorizationResponse } from '../parseAuthorizationResponse';

const discovery: OAuthDiscovery = {
  issuer: 'https://acme.twenty.com',
  authorization_endpoint: 'https://acme.twenty.com/authorize',
  token_endpoint: 'https://acme.twenty.com/oauth/token',
  registration_endpoint: 'https://acme.twenty.com/oauth/register',
  authorization_response_iss_parameter_supported: true,
};

const getCode = (search: string) =>
  getAuthorizationCodeOrThrow({
    response: parseAuthorizationResponse(search),
    expectedState: 'expected-state',
    discovery,
  });

describe('getAuthorizationCodeOrThrow', () => {
  it('returns the code when state and issuer match', () => {
    expect(
      getCode(
        '?code=abc&state=expected-state&iss=https%3A%2F%2Facme.twenty.com',
      ),
    ).toBe('abc');
  });

  it('rejects a mismatched state', () => {
    expect(() =>
      getCode('?code=abc&state=other&iss=https%3A%2F%2Facme.twenty.com'),
    ).toThrow('Invalid authorization state');
  });

  it('rejects a code from another issuer', () => {
    expect(() =>
      getCode('?code=abc&state=expected-state&iss=https%3A%2F%2Fevil.com'),
    ).toThrow('different OAuth issuer');
  });

  it('rejects a response without an issuer when the workspace sends one', () => {
    expect(() => getCode('?code=abc&state=expected-state')).toThrow(
      'different OAuth issuer',
    );
  });

  it('reports a denied consent as canceled', () => {
    expect(() =>
      getCode(
        '?error=access_denied&state=expected-state&iss=https%3A%2F%2Facme.twenty.com',
      ),
    ).toThrow('canceled');
  });
});
