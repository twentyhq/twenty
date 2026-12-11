import { msg } from '@lingui/core/macro';
import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { UserService } from 'src/engine/core-modules/user/services/user.service';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { WORKSPACE_MEMBER_REMOVAL_ACCESS_POLICY } from 'src/modules/workspace-member/constants/workspace-member-removal-access-policy.constant';

const removeWorkspaceMemberInputSchema = z.object({
  workspaceMemberId: z
    .uuid()
    .describe(
      'ID of the workspaceMember record to remove (find_records with objectName "workspaceMember")',
    ),
});

@DefineTool({
  name: 'remove_workspace_member',
  category: ToolCategory.WORKSPACE_MEMBER,
  accessPolicy: WORKSPACE_MEMBER_REMOVAL_ACCESS_POLICY,
  icon: 'IconUserMinus',
  isDestructive: true,
  description:
    'Remove a member from this workspace. They lose access at once; their records stay. A user who belongs to no other workspace has their account deleted. You cannot remove yourself: people leave a workspace from their own settings.',
})
export class RemoveWorkspaceMemberTool extends BaseTool<
  typeof removeWorkspaceMemberInputSchema
> {
  readonly inputSchema = removeWorkspaceMemberInputSchema;

  constructor(
    private readonly userService: UserService,
    private readonly userWorkspaceService: UserWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: { workspaceMemberId },
    context: { workspaceId, userId, userWorkspaceId },
  }: ToolExecuteArgs<
    typeof removeWorkspaceMemberInputSchema
  >): Promise<ToolOutput> {
    const workspaceMember =
      await this.userWorkspaceService.getWorkspaceMemberOrThrow({
        workspaceMemberId,
        workspaceId,
      });

    if (workspaceMember.userId === userId) {
      throw new PermissionsException(
        'You cannot remove yourself: leave a workspace from your own settings.',
        PermissionsExceptionCode.PERMISSION_DENIED,
        {
          userFriendlyMessage: msg`You can leave a workspace from your own settings, not through a tool.`,
        },
      );
    }

    await this.userService.deleteUserWorkspaceAndPotentiallyDeleteUser({
      userId: workspaceMember.userId,
      workspaceId,
      actingUserWorkspaceId: userWorkspaceId,
    });

    const memberName =
      `${workspaceMember.name?.firstName ?? ''} ${workspaceMember.name?.lastName ?? ''}`.trim();

    return {
      success: true,
      message: `Removed ${memberName || 'the member'} from the workspace.`,
      result: { workspaceMemberId, removed: true },
    };
  }
}
