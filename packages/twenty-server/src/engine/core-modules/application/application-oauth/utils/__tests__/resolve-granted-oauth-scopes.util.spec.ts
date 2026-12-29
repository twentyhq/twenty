import { resolveGrantedOAuthScopes } from 'src/engine/core-modules/application/application-oauth/utils/resolve-granted-oauth-scopes.util';

describe('resolveGrantedOAuthScopes', () => {
  it('should keep the scopes the member granted', () => {
    expect(resolveGrantedOAuthScopes(['profile'])).toEqual(['profile']);
  });

  it.each([null, undefined, []])(
    'should not limit a grant that records %p',
    (scopes) => {
      expect(resolveGrantedOAuthScopes(scopes)).toEqual(['api', 'profile']);
    },
  );
});
