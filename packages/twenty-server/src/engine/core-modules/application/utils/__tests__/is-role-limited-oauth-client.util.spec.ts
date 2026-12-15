import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { isRoleLimitedOAuthClient } from 'src/engine/core-modules/application/utils/is-role-limited-oauth-client.util';

const ROLE_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

describe('isRoleLimitedOAuthClient', () => {
  it('should flag an OAuth client with its own role', () => {
    expect(
      isRoleLimitedOAuthClient({
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        requestedRoleId: ROLE_ID,
      }),
    ).toBe(true);
  });

  it('should not flag an OAuth client that keeps its user reach', () => {
    expect(
      isRoleLimitedOAuthClient({
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        requestedRoleId: null,
      }),
    ).toBe(false);
  });

  it('should not flag an installed application, which only reaches its own logic functions', () => {
    expect(
      isRoleLimitedOAuthClient({
        sourceType: ApplicationRegistrationSourceType.NPM,
        requestedRoleId: ROLE_ID,
      }),
    ).toBe(false);
  });

  it('should not flag a caller without an application', () => {
    expect(isRoleLimitedOAuthClient(undefined)).toBe(false);
  });
});
