import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { EmailGroupAccessService } from 'src/engine/core-modules/emailing-domain/services/email-group-access.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MESSAGE_SUPPRESSION_WRITE_ACCESS_POLICY } from 'src/modules/emailing/constants/message-suppression-write-access-policy.constant';
import { MessageSuppressionService } from 'src/modules/emailing/services/message-suppression.service';

const deleteCampaignSuppressionInputSchema = z.strictObject({
  id: z.uuid().describe('Suppression ID, from list_campaign_suppressions.'),
});

@DefineTool({
  name: 'delete_campaign_suppression',
  category: ToolCategory.ACTION,
  accessPolicy: MESSAGE_SUPPRESSION_WRITE_ACCESS_POLICY,
  icon: 'IconTrash',
  isDestructive: true,
  description:
    'Remove a suppression so campaigns can email the address again. Only do this when the person behind the address asked to be resubscribed. ' +
    'Unsubscribes and tracking opt-outs can be removed; bounces and spam complaints cannot.',
})
export class DeleteCampaignSuppressionTool extends BaseTool<
  typeof deleteCampaignSuppressionInputSchema
> {
  readonly inputSchema = deleteCampaignSuppressionInputSchema;

  constructor(
    private readonly messageSuppressionService: MessageSuppressionService,
    private readonly emailGroupAccessService: EmailGroupAccessService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof deleteCampaignSuppressionInputSchema
  >): Promise<ToolOutput> {
    this.emailGroupAccessService.validateEmailGroupAccessOrThrow();

    await this.messageSuppressionService.removeSuppression({
      workspaceId,
      suppressionId: id,
    });

    return {
      success: true,
      message: 'Suppression removed',
      result: { id, deleted: true },
    };
  }
}
