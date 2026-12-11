import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

export type WorkflowToolContext = {
  workspaceId: string;
  userWorkspaceId?: string;
  authContext: WorkspaceAuthContext;
};
