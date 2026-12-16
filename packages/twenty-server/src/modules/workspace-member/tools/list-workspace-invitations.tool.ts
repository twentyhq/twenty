import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKSPACE_INVITATION_READ_ACCESS_POLICY } from 'src/engine/core-modules/workspace-invitation/constants/workspace-invitation-read-access-policy.constant';
import { WorkspaceInvitationService } from 'src/engine/core-modules/workspace-invitation/services/workspace-invitation.service';
import { toWorkspaceInvitationToolResult } from 'src/modules/workspace-member/tools/utils/to-workspace-invitation-tool-result.util';

const listWorkspaceInvitationsInputSchema = z.strictObject({});

@DefineTool({
  name: 'list_workspace_invitations',
  category: ToolCategory.WORKSPACE_MEMBER,
  accessPolicy: WORKSPACE_INVITATION_READ_ACCESS_POLICY,
  icon: 'IconMail',
  isReadOnly: true,
  description:
    'List the invitations to this workspace that were sent and not yet accepted or revoked, with their email, role and expiry. Members who already joined are workspaceMember records (find_records).',
})
export class ListWorkspaceInvitationsTool extends BaseTool<
  typeof listWorkspaceInvitationsInputSchema
> {
  readonly inputSchema = listWorkspaceInvitationsInputSchema;

  constructor(
    private readonly workspaceInvitationService: WorkspaceInvitationService,
  ) {
    super();
  }

  async execute({
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof listWorkspaceInvitationsInputSchema
  >): Promise<ToolOutput> {
    const invitations =
      await this.workspaceInvitationService.loadWorkspaceInvitations({
        id: workspaceId,
      });

    return {
      success: true,
      message: `Found ${invitations.length} pending invitation(s).`,
      result: {
        invitations: invitations.map(toWorkspaceInvitationToolResult),
      },
    };
  }
}
