import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { EmailGroupAccessService } from 'src/engine/core-modules/emailing-domain/services/email-group-access.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { UNSUBSCRIBE_TOPIC_ACCESS_POLICY } from 'src/modules/emailing/constants/unsubscribe-topic-access-policy.constant';
import { UnsubscribeTopicService } from 'src/modules/emailing/services/unsubscribe-topic.service';

const deleteUnsubscribeTopicInputSchema = z.strictObject({
  id: z.uuid().describe('Unsubscribe topic ID, from list_unsubscribe_topics.'),
});

@DefineTool({
  name: 'delete_unsubscribe_topic',
  category: ToolCategory.ACTION,
  accessPolicy: UNSUBSCRIBE_TOPIC_ACCESS_POLICY,
  icon: 'IconTrash',
  isDestructive: true,
  description:
    'Delete an unsubscribe topic, like deleting it in the settings. It cannot be restored.',
})
export class DeleteUnsubscribeTopicTool extends BaseTool<
  typeof deleteUnsubscribeTopicInputSchema
> {
  readonly inputSchema = deleteUnsubscribeTopicInputSchema;

  constructor(
    private readonly unsubscribeTopicService: UnsubscribeTopicService,
    private readonly emailGroupAccessService: EmailGroupAccessService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof deleteUnsubscribeTopicInputSchema
  >): Promise<ToolOutput> {
    this.emailGroupAccessService.validateEmailGroupAccessOrThrow();

    await this.unsubscribeTopicService.deleteUnsubscribeTopic(workspaceId, id);

    return {
      success: true,
      message: 'Unsubscribe topic deleted',
      result: { id, deleted: true },
    };
  }
}
