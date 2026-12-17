import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { EmailGroupAccessService } from 'src/engine/core-modules/emailing-domain/services/email-group-access.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { UNSUBSCRIBE_TOPIC_ACCESS_POLICY } from 'src/modules/emailing/constants/unsubscribe-topic-access-policy.constant';
import { UnsubscribeTopicService } from 'src/modules/emailing/services/unsubscribe-topic.service';

const listUnsubscribeTopicsInputSchema = z.strictObject({});

@DefineTool({
  name: 'list_unsubscribe_topics',
  isReadOnly: true,
  category: ToolCategory.ACTION,
  accessPolicy: UNSUBSCRIBE_TOPIC_ACCESS_POLICY,
  icon: 'IconTags',
  description:
    'List the unsubscribe topics recipients can opt out of one at a time (e.g. Newsletter, Product updates), by name. ' +
    'A campaign sent under a topic skips people unsubscribed from that topic; set it on the messageCampaign unsubscribeTopicId field.',
})
export class ListUnsubscribeTopicsTool extends BaseTool<
  typeof listUnsubscribeTopicsInputSchema
> {
  readonly inputSchema = listUnsubscribeTopicsInputSchema;

  constructor(
    private readonly unsubscribeTopicService: UnsubscribeTopicService,
    private readonly emailGroupAccessService: EmailGroupAccessService,
  ) {
    super();
  }

  async execute({
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof listUnsubscribeTopicsInputSchema
  >): Promise<ToolOutput> {
    this.emailGroupAccessService.validateEmailGroupAccessOrThrow();

    const unsubscribeTopics =
      await this.unsubscribeTopicService.getUnsubscribeTopics(workspaceId);

    return {
      success: true,
      message: `Found ${unsubscribeTopics.length} unsubscribe topic(s)`,
      result: {
        unsubscribeTopics: unsubscribeTopics.map(
          ({ id, name, description, visibility }) => ({
            id,
            name,
            description,
            visibility,
          }),
        ),
      },
    };
  }
}
