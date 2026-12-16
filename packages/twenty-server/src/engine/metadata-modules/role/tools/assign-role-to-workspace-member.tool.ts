import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { RoleAssignmentWriteService } from 'src/engine/permissions/role-assignment/role-assignment-write.service';
import { ROLE_ASSIGNMENT_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-assignment-access-policy.constant';

const assignRoleToWorkspaceMemberInputSchema = z.strictObject({
  workspaceMemberId: z
    .uuid()
    .describe('Id of the workspace member to assign the role to'),
  roleId: z.uuid().describe('Id of the role to assign'),
});

@DefineTool({
  name: 'assign_role_to_workspace_member',
  isDestructive: true,
  category: ToolCategory.ROLE,
  accessPolicy: ROLE_ASSIGNMENT_ACCESS_POLICY,
  description: `Assign a role to a workspace member, replacing their current role.

You cannot change your own role, assign a role that does not allow user assignment (canBeAssignedToUsers=false), or remove the admin role from the last administrator.`,
})
export class AssignRoleToWorkspaceMemberTool extends BaseTool<
  typeof assignRoleToWorkspaceMemberInputSchema
> {
  readonly inputSchema = assignRoleToWorkspaceMemberInputSchema;

  constructor(
    private readonly roleAssignmentWriteService: RoleAssignmentWriteService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId },
  }: ToolExecuteArgs<
    typeof assignRoleToWorkspaceMemberInputSchema
  >): Promise<ToolOutput> {
    const { workspaceMember } =
      await this.roleAssignmentWriteService.assignRoleToWorkspaceMember({
        workspaceId,
        workspaceMemberId: input.workspaceMemberId,
        roleId: input.roleId,
        actingUserWorkspaceId: userWorkspaceId,
      });

    return {
      success: true,
      message:
        `Role assigned to workspace member ${workspaceMember.name?.firstName ?? ''} ${workspaceMember.name?.lastName ?? ''}`.trim(),
      result: {
        workspaceMemberId: input.workspaceMemberId,
        roleId: input.roleId,
      },
    };
  }
}
