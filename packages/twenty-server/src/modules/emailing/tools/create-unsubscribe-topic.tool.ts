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

const createUnsubscribeTopicInputSchema = z.strictObject({
  name: z
    .string()
    .min(1)
    .max(256)
    .describe('The name recipients see, e.g. "Product updates".'),
  description: z
    .string()
    .max(1024)
    .optional()
    .describe('Shown to recipients under the name.'),
  visibility: z
    .enum(UnsubscribeTopicVisibility)
    .optional()
    .describe(
      'PUBLIC topics are listed on the unsubscribe preferences page; PRIVATE (default) topics are not.',
    ),
});

@DefineTool({
  name: 'create_unsubscribe_topic',
  category: ToolCategory.ACTION,
  accessPolicy: UNSUBSCRIBE_TOPIC_ACCESS_POLICY,
  icon: 'IconTag',
  description:
    'Create an unsubscribe topic, so recipients can opt out of one kind of campaign without unsubscribing from all of them. Returns the topic.',
})
export class CreateUnsubscribeTopicTool extends BaseTool<
  typeof createUnsubscribeTopicInputSchema
> {
  readonly inputSchema = createUnsubscribeTopicInputSchema;

  constructor(
    private readonly unsubscribeTopicService: UnsubscribeTopicService,
    private readonly emailGroupAccessService: EmailGroupAccessService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof createUnsubscribeTopicInputSchema
  >): Promise<ToolOutput> {
    this.emailGroupAccessService.validateEmailGroupAccessOrThrow();

    const { id, name, description, visibility } =
      await this.unsubscribeTopicService.createUnsubscribeTopic(
        workspaceId,
        input,
      );

    return {
      success: true,
      message: `Created unsubscribe topic "${name}"`,
      result: { id, name, description, visibility },
    };
  }
}
