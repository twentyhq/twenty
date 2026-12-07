import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

export const getCallingApplicationFromAuthContext = (
  authContext: WorkspaceAuthContext,
) => ('application' in authContext ? authContext.application : undefined);
