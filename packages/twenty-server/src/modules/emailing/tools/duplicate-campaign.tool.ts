import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MESSAGE_CAMPAIGN_DUPLICATE_ACCESS_POLICY } from 'src/modules/emailing/constants/message-campaign-duplicate-access-policy.constant';
import {
  type DuplicatedCampaign,
  MessageCampaignDraftService,
} from 'src/modules/emailing/services/message-campaign-draft.service';

const duplicateCampaignInputSchema = z.strictObject({
  id: z.uuid().describe('The UUID of the messageCampaign record to copy.'),
});

@DefineTool({
  name: 'duplicate_campaign',
  category: ToolCategory.ACTION,
  accessPolicy: MESSAGE_CAMPAIGN_DUPLICATE_ACCESS_POLICY,
  icon: 'IconCopy',
  description:
    'Copy an email campaign into a new draft, like the Duplicate action in the app: same subject, body, sender, list and unsubscribe topic, named "<name> (Copy)". ' +
    'Works on campaigns in any status, so a sent campaign can be re-run; statistics and schedule are not copied. Returns the new campaign id.',
})
export class DuplicateCampaignTool extends BaseTool<
  typeof duplicateCampaignInputSchema
> {
  readonly inputSchema = duplicateCampaignInputSchema;

  constructor(
    private readonly messageCampaignDraftService: MessageCampaignDraftService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { authContext },
  }: ToolExecuteArgs<typeof duplicateCampaignInputSchema>): Promise<
    ToolOutput<DuplicatedCampaign>
  > {
    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Failed to duplicate campaign',
        error: 'This tool needs an authenticated caller',
      };
    }

    const campaign = await this.messageCampaignDraftService.duplicateAsDraft({
      authContext,
      campaignId: id,
    });

    return {
      success: true,
      message: `Duplicated the campaign as draft "${campaign.name}"`,
      result: campaign,
    };
  }
}
