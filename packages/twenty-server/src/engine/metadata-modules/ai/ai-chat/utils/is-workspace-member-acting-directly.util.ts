import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';

// Workflows and apps acting for a member run as that member, with their application attached
export const isWorkspaceMemberActingDirectly = (
  authContext: WorkspaceAuthContext,
): boolean => classifyWorkspaceAuthContext(authContext)?.kind === 'userSession';
