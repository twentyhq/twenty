import { type Request } from 'express';

import { InsufficientOAuthScopeException } from 'src/engine/core-modules/application/application-oauth/exceptions/insufficient-oauth-scope.exception';
import { assertOAuthScopesCoverRequestOrThrow } from 'src/engine/core-modules/application/application-oauth/utils/assert-oauth-scopes-cover-request-or-throw.util';

const setHeader = jest.fn();

const assertScopes = ({
  oAuthScopes,
  isProfileScopeSufficient = false,
  originalUrl = '/rest/companies',
}: {
  oAuthScopes: string[] | undefined;
  isProfileScopeSufficient?: boolean;
  originalUrl?: string;
}) =>
  assertOAuthScopesCoverRequestOrThrow({
    request: {
      protocol: 'https',
      get: () => 'acme.twenty.com',
      originalUrl,
      res: { setHeader },
    } as unknown as Request,
    oAuthScopes,
    isProfileScopeSufficient,
  });

describe('assertOAuthScopesCoverRequestOrThrow', () => {
  beforeEach(() => setHeader.mockClear());

  it('should accept a token that scopes do not limit', () => {
    expect(() => assertScopes({ oAuthScopes: undefined })).not.toThrow();
  });

  it('should accept the api scope', () => {
    expect(() => assertScopes({ oAuthScopes: ['api'] })).not.toThrow();
    expect(setHeader).not.toHaveBeenCalled();
  });

  it('should accept the profile scope only where it is sufficient', () => {
    expect(() =>
      assertScopes({
        oAuthScopes: ['profile'],
        isProfileScopeSufficient: true,
      }),
    ).not.toThrow();
    expect(() => assertScopes({ oAuthScopes: ['profile'] })).toThrow(
      InsufficientOAuthScopeException,
    );
  });

  it('should refuse an unknown scope even where the profile is sufficient', () => {
    expect(() =>
      assertScopes({ oAuthScopes: ['read'], isProfileScopeSufficient: true }),
    ).toThrow(InsufficientOAuthScopeException);
  });

  it.each([
    ['/rest/companies', ''],
    ['/mcp?mode=direct', '/mcp'],
  ])(
    'should challenge %s with the metadata of its resource',
    (originalUrl, resourcePath) => {
      expect(() =>
        assertScopes({ oAuthScopes: ['profile'], originalUrl }),
      ).toThrow(InsufficientOAuthScopeException);
      expect(setHeader).toHaveBeenCalledWith(
        'WWW-Authenticate',
        `Bearer error="insufficient_scope", resource_metadata="https://acme.twenty.com/.well-known/oauth-protected-resource${resourcePath}", scope="api"`,
      );
    },
  );
});
