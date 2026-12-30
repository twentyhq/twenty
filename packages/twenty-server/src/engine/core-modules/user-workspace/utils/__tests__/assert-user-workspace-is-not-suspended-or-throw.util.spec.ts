import { AuthExceptionCode } from 'src/engine/core-modules/auth/auth.exception';
import { assertUserWorkspaceIsNotSuspendedOrThrow } from 'src/engine/core-modules/user-workspace/utils/assert-user-workspace-is-not-suspended-or-throw.util';

describe('assertUserWorkspaceIsNotSuspendedOrThrow', () => {
  it('accepts an active member', () => {
    expect(() =>
      assertUserWorkspaceIsNotSuspendedOrThrow({
        userWorkspace: { suspendedAt: null },
      }),
    ).not.toThrow();
  });

  it('refuses a suspended member as forbidden by default', () => {
    expect(() =>
      assertUserWorkspaceIsNotSuspendedOrThrow({
        userWorkspace: { suspendedAt: new Date() },
      }),
    ).toThrow(
      expect.objectContaining({
        code: AuthExceptionCode.FORBIDDEN_EXCEPTION,
      }),
    );
  });

  it('refuses a suspended cached member with the requested code', () => {
    expect(() =>
      assertUserWorkspaceIsNotSuspendedOrThrow({
        userWorkspace: { suspendedAt: '2026-01-01T00:00:00.000Z' },
        exceptionCode: AuthExceptionCode.UNAUTHENTICATED,
      }),
    ).toThrow(
      expect.objectContaining({ code: AuthExceptionCode.UNAUTHENTICATED }),
    );
  });
});
