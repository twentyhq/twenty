import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKSPACE_INVITATION_DELETE_ACCESS_POLICY } from 'src/engine/core-modules/workspace-invitation/constants/workspace-invitation-delete-access-policy.constant';
import { WorkspaceInvitationService } from 'src/engine/core-modules/workspace-invitation/services/workspace-invitation.service';
import {
  WorkspaceInvitationException,
  WorkspaceInvitationExceptionCode,
} from 'src/engine/core-modules/workspace-invitation/workspace-invitation.exception';

const revokeWorkspaceInvitationInputSchema = z.strictObject({
  id: z.uuid().describe('Invitation ID, from list_workspace_invitations'),
});

@DefineTool({
  name: 'revoke_workspace_invitation',
  category: ToolCategory.WORKSPACE_MEMBER,
  accessPolicy: WORKSPACE_INVITATION_DELETE_ACCESS_POLICY,
  icon: 'IconMailOff',
  isDestructive: true,
  description:
    'Revoke a pending invitation so its link no longer lets anyone join. The person can be invited again later with invite_workspace_members.',
})
export class RevokeWorkspaceInvitationTool extends BaseTool<
  typeof revokeWorkspaceInvitationInputSchema
> {
  readonly inputSchema = revokeWorkspaceInvitationInputSchema;

  constructor(
    private readonly workspaceInvitationService: WorkspaceInvitationService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof revokeWorkspaceInvitationInputSchema
  >): Promise<ToolOutput> {
    const outcome =
      await this.workspaceInvitationService.deleteWorkspaceInvitation(
        id,
        workspaceId,
      );

    if (outcome === 'error') {
      throw new WorkspaceInvitationException(
        `Invitation ${id} not found`,
        WorkspaceInvitationExceptionCode.INVALID_INVITATION,
      );
    }

    return {
      success: true,
      message: 'Invitation revoked.',
      result: { id, revoked: true },
    };
  }
}
