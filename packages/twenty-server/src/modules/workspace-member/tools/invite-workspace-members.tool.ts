import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { ToolCategory } from 'twenty-shared/ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';
import { z } from 'zod';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKSPACE_INVITATION_WRITE_ACCESS_POLICY } from 'src/engine/core-modules/workspace-invitation/constants/workspace-invitation-write-access-policy.constant';
import { WorkspaceInvitationService } from 'src/engine/core-modules/workspace-invitation/services/workspace-invitation.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { toWorkspaceInvitationToolResult } from 'src/modules/workspace-member/tools/utils/to-workspace-invitation-tool-result.util';

const inviteWorkspaceMembersInputSchema = z.object({
  emails: z
    .array(z.email())
    .min(1)
    .max(50)
    .describe('Email addresses to invite'),
  roleId: z
    .uuid()
    .optional()
    .describe(
      'Role the invited people get when they join, from list_roles. Needs the Roles permission. Omit for the default role.',
    ),
});

@DefineTool({
  name: 'invite_workspace_members',
  category: ToolCategory.WORKSPACE_MEMBER,
  accessPolicy: WORKSPACE_INVITATION_WRITE_ACCESS_POLICY,
  icon: 'IconUserPlus',
  isDestructive: true,
  isOpenWorld: true,
  description:
    'Email an invitation to join this workspace, sent in your name. list_workspace_invitations shows the pending ones and when they expire. Addresses already invited or already members are skipped and reported in errors.',
})
export class InviteWorkspaceMembersTool extends BaseTool<
  typeof inviteWorkspaceMembersInputSchema
> {
  readonly inputSchema = inviteWorkspaceMembersInputSchema;

  constructor(
    private readonly workspaceInvitationService: WorkspaceInvitationService,
    private readonly settingPermissionsService: SettingPermissionsService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {
    super();
  }

  async execute({
    input: { emails, roleId },
    context: { authContext },
  }: ToolExecuteArgs<
    typeof inviteWorkspaceMembersInputSchema
  >): Promise<ToolOutput> {
    if (!isDefined(authContext) || !isUserAuthContext(authContext)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
        {
          userFriendlyMessage: msg`Invitations can only be sent by a workspace member.`,
        },
      );
    }

    if (
      isDefined(roleId) &&
      !(await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.ROLES,
      }))
    ) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
        {
          userFriendlyMessage: msg`Choosing the role of an invitation needs the Roles permission.`,
        },
      );
    }

    const { success, errors, result } =
      await this.workspaceInvitationService.sendInvitations({
        emails: [...new Set(emails)],
        workspace: await this.workspaceRepository.findOneByOrFail({
          id: authContext.workspace.id,
        }),
        sender: authContext.workspaceMember,
        roleId,
      });

    return {
      success,
      message: `Sent ${result.length} invitation(s)${errors.length > 0 ? `, ${errors.length} failed` : ''}.`,
      result: {
        invitations: result.map(toWorkspaceInvitationToolResult),
        errors,
      },
    };
  }
}
