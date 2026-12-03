import { ToolCategory } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { AGENT_CHAT_CHANNEL_SETTINGS_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-channel-settings-access-policy.constant';
import { AgentChatChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel.service';
import { toInboxChannelToolResult } from 'src/engine/metadata-modules/ai/ai-chat/utils/to-inbox-channel-tool-result.util';

const createInboxChannelInputSchema = z.object({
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
  accessPolicy: {
    ...AGENT_CHAT_CHANNEL_SETTINGS_ACCESS_POLICY,
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
  },
  description: `Create an inbox channel, a shared space of the AI chat inbox that conversations are filed in, open to the given roles. Requires the AI settings permission.`,
})
export class CreateInboxChannelTool extends BaseTool<
  typeof createInboxChannelInputSchema
> {
  readonly inputSchema = createInboxChannelInputSchema;

  constructor(private readonly channelService: AgentChatChannelService) {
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
      const message = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        message: `Failed to create inbox channel: ${message}`,
        error: message,
      };
    }
  }
}
