import { type ImpersonationAuthorizationUser } from 'src/engine/core-modules/impersonation/utils/impersonation-authorization-user.type';
import { userHasAdminPrivileges } from 'src/engine/core-modules/impersonation/utils/user-has-admin-privileges.util';

export const isServerAdminAtWorkspaceLimit = ({
  user,
  userWorkspaceCount,
  isServerAdminLimitedToOneWorkspace,
}: {
  user: ImpersonationAuthorizationUser;
  userWorkspaceCount: number;
  isServerAdminLimitedToOneWorkspace: boolean;
}): boolean =>
  isServerAdminLimitedToOneWorkspace &&
  userHasAdminPrivileges(user) &&
  userWorkspaceCount > 0;
