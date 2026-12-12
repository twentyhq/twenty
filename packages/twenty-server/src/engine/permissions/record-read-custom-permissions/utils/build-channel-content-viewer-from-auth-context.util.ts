import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ChannelContentViewer } from 'src/engine/permissions/record-read-custom-permissions/types/channel-content-viewer.type';

export const buildChannelContentViewerFromAuthContext = (
  authContext: WorkspaceAuthContext,
): ChannelContentViewer => ({
  workspaceId: authContext.workspace.id,
  userWorkspaceId: isUserAuthContext(authContext)
    ? authContext.userWorkspaceId
    : undefined,
  applicationId: isApplicationAuthContext(authContext)
    ? authContext.application.id
    : undefined,
});
