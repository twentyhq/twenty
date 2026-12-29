import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';

export const assertUserWorkspaceIsNotSuspendedOrThrow = (
  userWorkspace: { suspendedAt?: Date | string | null },
  exceptionCode:
    | typeof AuthExceptionCode.FORBIDDEN_EXCEPTION
    | typeof AuthExceptionCode.UNAUTHENTICATED = AuthExceptionCode.FORBIDDEN_EXCEPTION,
): void => {
  if (!isDefined(userWorkspace.suspendedAt)) {
    return;
  }

  throw new AuthException(
    'User is suspended in this workspace',
    exceptionCode,
    {
      userFriendlyMessage: msg`Your access to this workspace is suspended. Contact a workspace admin.`,
    },
  );
};
