import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { UserModule } from 'src/engine/core-modules/user/user.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceInvitationModule } from 'src/engine/core-modules/workspace-invitation/workspace-invitation.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { InviteWorkspaceMembersTool } from 'src/modules/workspace-member/tools/invite-workspace-members.tool';
import { ListWorkspaceInvitationsTool } from 'src/modules/workspace-member/tools/list-workspace-invitations.tool';
import { RemoveWorkspaceMemberTool } from 'src/modules/workspace-member/tools/remove-workspace-member.tool';
import { RevokeWorkspaceInvitationTool } from 'src/modules/workspace-member/tools/revoke-workspace-invitation.tool';

@Module({
  imports: [
    TypeOrmModule.forFeature([WorkspaceEntity]),
    WorkspaceInvitationModule,
    UserModule,
    UserWorkspaceModule,
    PermissionsModule,
  ],
  providers: [
    InviteWorkspaceMembersTool,
    ListWorkspaceInvitationsTool,
    RevokeWorkspaceInvitationTool,
    RemoveWorkspaceMemberTool,
  ],
})
export class WorkspaceMemberToolsModule {}
