import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { UnsubscribeTopicVisibility } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-topic-visibility.type';
import { EmailGroupAccessService } from 'src/engine/core-modules/emailing-domain/services/email-group-access.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { UNSUBSCRIBE_TOPIC_ACCESS_POLICY } from 'src/modules/emailing/constants/unsubscribe-topic-access-policy.constant';
import { UnsubscribeTopicService } from 'src/modules/emailing/services/unsubscribe-topic.service';

const saveUnsubscribeTopicInputSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe(
      'Omit to create a topic. Give a topic ID from list_unsubscribe_topics to update it.',
    ),
  name: z
    .string()
    .min(1)
    .max(256)
    .optional()
    .describe(
      'The name recipients see, e.g. "Product updates". Required to create.',
    ),
  description: z
    .string()
    .max(1024)
    .nullable()
    .optional()
    .describe('Shown to recipients under the name. Null clears it.'),
  visibility: z
    .enum(UnsubscribeTopicVisibility)
    .optional()
    .describe(
      'PUBLIC topics are listed on the unsubscribe preferences page; PRIVATE (default) topics are not.',
    ),
});

@DefineTool({
  name: 'save_unsubscribe_topic',
  category: ToolCategory.ACTION,
  accessPolicy: UNSUBSCRIBE_TOPIC_ACCESS_POLICY,
  icon: 'IconTag',
  description:
    'Create an unsubscribe topic, so recipients can opt out of one kind of campaign without unsubscribing from all of them, or update one with id. ' +
    'On update, omitted fields are left as they are. Returns the topic.',
})
export class SaveUnsubscribeTopicTool extends BaseTool<
  typeof saveUnsubscribeTopicInputSchema
> {
  readonly inputSchema = saveUnsubscribeTopicInputSchema;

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
    typeof saveUnsubscribeTopicInputSchema
  >): Promise<ToolOutput> {
    this.emailGroupAccessService.validateEmailGroupAccessOrThrow();

    if (!isDefined(id)) {
      const { name, description, visibility } = changes;

      if (!isDefined(name)) {
        return {
          success: false,
          message: 'Failed to create unsubscribe topic',
          error: 'A new topic needs a name',
        };
      }

      const topic = await this.unsubscribeTopicService.createUnsubscribeTopic(
        workspaceId,
        { name, description: description ?? undefined, visibility },
      );

      return {
        success: true,
        message: `Created unsubscribe topic "${topic.name}"`,
        result: {
          id: topic.id,
          name: topic.name,
          description: topic.description,
          visibility: topic.visibility,
        },
      };
    }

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
