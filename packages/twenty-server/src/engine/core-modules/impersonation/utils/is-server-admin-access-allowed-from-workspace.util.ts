import { isDefined } from 'twenty-shared/utils';

import { isServerAdminWorkspace } from 'src/engine/core-modules/impersonation/utils/is-server-admin-workspace.util';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';

export const isServerAdminAccessAllowedFromWorkspace = ({
  workspaceId,
  serverAdminWorkspaceId,
  authProvider,
}: {
  workspaceId: string | undefined;
  serverAdminWorkspaceId: string | undefined;
  authProvider: AuthProviderEnum | undefined;
}): boolean => {
  if (!isDefined(serverAdminWorkspaceId)) {
    return authProvider !== AuthProviderEnum.SSO;
  }

  return isServerAdminWorkspace({ workspaceId, serverAdminWorkspaceId });
};
