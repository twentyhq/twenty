import { describe, expect, it } from 'vitest';

import { getProxyAuthorizationToken } from '../get-proxy-authorization-token';

const toBasic = (credentials: string) =>
  `Basic ${Buffer.from(credentials).toString('base64')}`;

describe('getProxyAuthorizationToken', () => {
  it('returns the password of Basic credentials', () => {
    expect(getProxyAuthorizationToken(toBasic('twenty:a.b.c'))).toBe('a.b.c');
  });

  it.each([undefined, 'Bearer a.b.c', toBasic('no-password')])(
    'returns null for %s',
    (proxyAuthorization) => {
      expect(getProxyAuthorizationToken(proxyAuthorization)).toBeNull();
    },
  );
});
