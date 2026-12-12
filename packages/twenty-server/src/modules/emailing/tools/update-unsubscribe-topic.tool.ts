import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { UnsubscribeTopicVisibility } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-topic-visibility.type';
import { EmailGroupAccessService } from 'src/engine/core-modules/emailing-domain/services/email-group-access.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { UNSUBSCRIBE_TOPIC_ACCESS_POLICY } from 'src/modules/emailing/constants/unsubscribe-topic-access-policy.constant';
import { UnsubscribeTopicService } from 'src/modules/emailing/services/unsubscribe-topic.service';

const updateUnsubscribeTopicInputSchema = z.strictObject({
  id: z.uuid().describe('Unsubscribe topic ID, from list_unsubscribe_topics.'),
  name: z.string().min(1).max(256).optional(),
  description: z
    .string()
    .max(1024)
    .nullable()
    .optional()
    .describe('Null clears it.'),
  visibility: z
    .enum(UnsubscribeTopicVisibility)
    .optional()
    .describe(
      'PUBLIC topics are listed on the unsubscribe preferences page; PRIVATE topics are not.',
    ),
});

@DefineTool({
  name: 'update_unsubscribe_topic',
  category: ToolCategory.ACTION,
  accessPolicy: UNSUBSCRIBE_TOPIC_ACCESS_POLICY,
  icon: 'IconTag',
  description:
    'Rename an unsubscribe topic, or change its description or visibility. Omitted fields are left as they are. Returns the topic.',
})
export class UpdateUnsubscribeTopicTool extends BaseTool<
  typeof updateUnsubscribeTopicInputSchema
> {
  readonly inputSchema = updateUnsubscribeTopicInputSchema;

  constructor(
    private readonly unsubscribeTopicService: UnsubscribeTopicService,
    private readonly emailGroupAccessService: EmailGroupAccessService,
  ) {
    super();
  }

  async execute({
    input: { id, ...changes },
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof updateUnsubscribeTopicInputSchema
  >): Promise<ToolOutput> {
    this.emailGroupAccessService.validateEmailGroupAccessOrThrow();

    if (Object.keys(changes).length === 0) {
      return {
        success: false,
        message: 'Failed to update unsubscribe topic',
        error: 'Nothing to update: give a name, description or visibility',
      };
    }

    const { name, description, visibility } =
      await this.unsubscribeTopicService.updateUnsubscribeTopic(workspaceId, {
        id,
        ...changes,
      });

    return {
      success: true,
      message: `Updated unsubscribe topic "${name}"`,
      result: { id, name, description, visibility },
    };
  }
}
