import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

// A chat is reached through its owner rule, so its creator owns it from the
// insert on and can read it back
export const assignCreatorAsThreadOwner = <TData extends object>({
  data,
  authContext,
}: {
  data: TData;
  authContext: WorkspaceAuthContext;
}): TData =>
  isUserAuthContext(authContext)
    ? { ...data, workspaceMemberId: authContext.workspaceMemberId }
    : data;
