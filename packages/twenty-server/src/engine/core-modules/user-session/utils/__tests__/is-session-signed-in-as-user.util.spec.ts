import { isSessionSignedInAsUser } from 'src/engine/core-modules/user-session/utils/is-session-signed-in-as-user.util';

describe('isSessionSignedInAsUser', () => {
  it('refuses a browser without a session', () => {
    expect(
      isSessionSignedInAsUser({ sessionUserId: undefined, userId: 'user-a' }),
    ).toBe(false);
  });

  it('refuses a browser signed in as another user', () => {
    expect(
      isSessionSignedInAsUser({ sessionUserId: 'user-b', userId: 'user-a' }),
    ).toBe(false);
  });

  it('refuses an empty requesting user', () => {
    expect(isSessionSignedInAsUser({ sessionUserId: '', userId: '' })).toBe(
      false,
    );
  });

  it('accepts a browser signed in as the requesting user', () => {
    expect(
      isSessionSignedInAsUser({ sessionUserId: 'user-a', userId: 'user-a' }),
    ).toBe(true);
  });
});
