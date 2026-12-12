import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { EmailGroupAccessService } from 'src/engine/core-modules/emailing-domain/services/email-group-access.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MESSAGE_CAMPAIGN_SEND_ACCESS_POLICY } from 'src/modules/emailing/constants/message-campaign-send-access-policy.constant';
import { MessageCampaignLifecycleService } from 'src/modules/emailing/services/message-campaign-lifecycle.service';

const cancelCampaignInputSchema = z.strictObject({
  id: z.uuid().describe('The UUID of the messageCampaign record.'),
});

@DefineTool({
  name: 'cancel_campaign',
  category: ToolCategory.ACTION,
  accessPolicy: MESSAGE_CAMPAIGN_SEND_ACCESS_POLICY,
  icon: 'IconPlayerStop',
  isDestructive: true,
  description:
    'Cancel a scheduled or sending email campaign, like the Cancel action in the app. ' +
    'A scheduled campaign goes back to draft and nothing is sent. A sending campaign stops: emails still queued are skipped, emails already sent stay sent, and it cannot be resumed. ' +
    'Draft and finished campaigns cannot be canceled.',
})
export class CancelCampaignTool extends BaseTool<
  typeof cancelCampaignInputSchema
> {
  readonly inputSchema = cancelCampaignInputSchema;

  constructor(
    private readonly messageCampaignLifecycleService: MessageCampaignLifecycleService,
    private readonly emailGroupAccessService: EmailGroupAccessService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId, userWorkspaceId },
  }: ToolExecuteArgs<typeof cancelCampaignInputSchema>): Promise<ToolOutput> {
    if (!isDefined(userWorkspaceId)) {
      return {
        success: false,
        message: 'Failed to cancel campaign',
        error: 'This tool can only run on behalf of a workspace member',
      };
    }

    this.emailGroupAccessService.validateEmailGroupAccessOrThrow();

    const { canceledMessageCount } =
      await this.messageCampaignLifecycleService.cancelCampaignOrThrow({
        workspaceId,
        userWorkspaceId,
        campaignId: id,
      });

    return {
      success: true,
      message: `Campaign canceled; ${canceledMessageCount} queued email(s) will not be sent`,
      result: { id, canceledMessageCount },
    };
  }
}
