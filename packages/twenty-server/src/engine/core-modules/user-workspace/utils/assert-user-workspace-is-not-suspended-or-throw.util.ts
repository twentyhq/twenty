import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type FlatUserWorkspace } from 'src/engine/core-modules/user-workspace/types/flat-user-workspace.type';
import { type UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';

type AssertUserWorkspaceIsNotSuspendedOrThrowArgs = {
  userWorkspace:
    | Pick<UserWorkspaceEntity, 'suspendedAt'>
    | Pick<FlatUserWorkspace, 'suspendedAt'>;
  exceptionCode?:
    | typeof AuthExceptionCode.FORBIDDEN_EXCEPTION
    | typeof AuthExceptionCode.UNAUTHENTICATED;
};

export const assertUserWorkspaceIsNotSuspendedOrThrow = ({
  userWorkspace,
  exceptionCode = AuthExceptionCode.FORBIDDEN_EXCEPTION,
}: AssertUserWorkspaceIsNotSuspendedOrThrowArgs): void => {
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
