import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { buildFailedToolOutput } from 'src/engine/core-modules/tool/utils/build-failed-tool-output.util';
import { INBOX_CHANNEL_SETTINGS_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-settings-access-policy.constant';
import { InboxChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel.service';
import { toInboxChannelToolResult } from 'src/engine/metadata-modules/ai/ai-chat/utils/to-inbox-channel-tool-result.util';

const createInboxChannelInputSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1)
    .describe('Channel name, unique in the workspace'),
  icon: z
    .string()
    .optional()
    .describe('Icon identifier (e.g. "IconMessages", "IconBug")'),
  color: z.string().optional().describe('Optional colour'),
  roleIds: z
    .array(z.uuid())
    .default([])
    .describe(
      'Roles the channel is open to, from assignableRoles of list_inbox_channels. Roles that can access every channel see it anyway.',
    ),
});

@DefineTool({
  name: 'create_inbox_channel',
  category: ToolCategory.INBOX_CHANNEL,
  accessPolicy: INBOX_CHANNEL_SETTINGS_ACCESS_POLICY,
  description: `Create an inbox channel, a shared space of the AI chat inbox that conversations are filed in, open to the given roles. Requires the AI settings permission.`,
})
export class CreateInboxChannelTool extends BaseTool<
  typeof createInboxChannelInputSchema
> {
  readonly inputSchema = createInboxChannelInputSchema;

  constructor(private readonly channelService: InboxChannelService) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof createInboxChannelInputSchema
  >): Promise<ToolOutput> {
    try {
      const channel = await this.channelService.createChannel({
        workspaceId,
        name: input.name,
        icon: input.icon ?? null,
        color: input.color ?? null,
        roleIds: input.roleIds,
      });

      return {
        success: true,
        message: `Inbox channel "${channel.name}" created`,
        result: toInboxChannelToolResult(channel),
      };
    } catch (error) {
      return buildFailedToolOutput({
        failureMessage: 'Failed to create inbox channel',
        error,
      });
    }
  }
}
