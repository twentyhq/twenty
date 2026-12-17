import { type WorkspaceInvitation } from 'src/engine/core-modules/workspace-invitation/dtos/workspace-invitation.dto';

export const toWorkspaceInvitationToolResult = ({
  id,
  email,
  roleId,
  expiresAt,
}: WorkspaceInvitation) => ({
  id,
  email,
  roleId: roleId ?? null,
  expiresAt,
});
