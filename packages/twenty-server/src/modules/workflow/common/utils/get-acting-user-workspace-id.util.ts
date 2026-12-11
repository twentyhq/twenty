import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';

// API keys, applications and background jobs act for no member
export const getActingUserWorkspaceId = (): string | null => {
  const authContext = workspaceAuthContextStorage.getStore();

  return authContext !== undefined && isUserAuthContext(authContext)
    ? authContext.userWorkspaceId
    : null;
};
