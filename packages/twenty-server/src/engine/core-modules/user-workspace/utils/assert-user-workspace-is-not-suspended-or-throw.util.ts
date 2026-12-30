import { isDefined } from 'twenty-shared/utils';

import { AuthExceptionCode } from 'src/engine/core-modules/auth/auth.exception';
import {
  MemberSuspendedException,
  type MemberSuspendedExceptionCode,
} from 'src/engine/core-modules/user-workspace/member-suspended.exception';
import { type FlatUserWorkspace } from 'src/engine/core-modules/user-workspace/types/flat-user-workspace.type';
import { type UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';

type AssertUserWorkspaceIsNotSuspendedOrThrowArgs = {
  userWorkspace:
    | Pick<UserWorkspaceEntity, 'suspendedAt'>
    | Pick<FlatUserWorkspace, 'suspendedAt'>;
  exceptionCode?: MemberSuspendedExceptionCode;
};

export const assertUserWorkspaceIsNotSuspendedOrThrow = ({
  userWorkspace,
  exceptionCode = AuthExceptionCode.FORBIDDEN_EXCEPTION,
}: AssertUserWorkspaceIsNotSuspendedOrThrowArgs): void => {
  if (isDefined(userWorkspace.suspendedAt)) {
    throw new MemberSuspendedException({ code: exceptionCode });
  }
};
