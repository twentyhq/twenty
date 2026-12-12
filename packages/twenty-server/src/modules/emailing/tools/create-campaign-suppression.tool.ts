import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { EmailGroupAccessService } from 'src/engine/core-modules/emailing-domain/services/email-group-access.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MESSAGE_SUPPRESSION_WRITE_ACCESS_POLICY } from 'src/modules/emailing/constants/message-suppression-write-access-policy.constant';
import { MessageSuppressionService } from 'src/modules/emailing/services/message-suppression.service';

const createCampaignSuppressionInputSchema = z.strictObject({
  emailAddress: z.email().describe('The address campaigns must stop emailing.'),
  unsubscribeTopicId: z
    .uuid()
    .optional()
    .describe(
      'Only unsubscribe from campaigns of this topic, from list_unsubscribe_topics. Omit to unsubscribe from all campaigns.',
    ),
});

@DefineTool({
  name: 'create_campaign_suppression',
  category: ToolCategory.ACTION,
  accessPolicy: MESSAGE_SUPPRESSION_WRITE_ACCESS_POLICY,
  icon: 'IconMailOff',
  description:
    'Unsubscribe an email address from campaigns on their behalf, from all campaigns or from one unsubscribe topic, like adding a suppression in the settings. ' +
    'Campaigns then skip the address. Returns the suppression; delete_campaign_suppression undoes it.',
})
export class CreateCampaignSuppressionTool extends BaseTool<
  typeof createCampaignSuppressionInputSchema
> {
  readonly inputSchema = createCampaignSuppressionInputSchema;

  constructor(
    private readonly messageSuppressionService: MessageSuppressionService,
    private readonly emailGroupAccessService: EmailGroupAccessService,
  ) {
    super();
  }

  async execute({
    input: { emailAddress, unsubscribeTopicId },
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof createCampaignSuppressionInputSchema
  >): Promise<ToolOutput> {
    this.emailGroupAccessService.validateEmailGroupAccessOrThrow();

    const suppression = await this.messageSuppressionService.suppressManually({
      workspaceId,
      emailAddress,
      unsubscribeTopicId,
    });

    return {
      success: true,
      message: `${suppression.emailAddress} no longer receives these campaigns`,
      result: {
        id: suppression.id,
        emailAddress: suppression.emailAddress,
        reason: suppression.reason,
        unsubscribeTopicId: suppression.unsubscribeTopicId,
        createdAt: suppression.createdAt,
      },
    };
  }
}
