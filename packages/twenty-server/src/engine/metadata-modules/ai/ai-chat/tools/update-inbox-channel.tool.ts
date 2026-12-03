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

const updateInboxChannelInputSchema = z.object({
  id: z.uuid().describe('Id of the inbox channel to update'),
  name: z.string().trim().min(1).optional().describe('New channel name'),
  icon: z
    .string()
    .nullable()
    .optional()
    .describe('New icon, or null to clear it'),
  color: z
    .string()
    .nullable()
    .optional()
    .describe('New colour, or null to clear it'),
  position: z.number().optional().describe('New position in the channel list'),
  roleIds: z
    .array(z.uuid())
    .optional()
    .describe(
      'Replaces the roles the channel is open to; conversations already filed follow the new access.',
    ),
});

@DefineTool({
  name: 'update_inbox_channel',
  category: ToolCategory.INBOX_CHANNEL,
  accessPolicy: {
    ...AGENT_CHAT_CHANNEL_SETTINGS_ACCESS_POLICY,
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
  },
  description: `Rename, restyle, reorder an inbox channel or change the roles it is open to. Only the fields passed change. Requires the AI settings permission.`,
})
export class UpdateInboxChannelTool extends BaseTool<
  typeof updateInboxChannelInputSchema
> {
  readonly inputSchema = updateInboxChannelInputSchema;

  constructor(private readonly channelService: AgentChatChannelService) {
    super();
  }

  async execute({
    input: { id, ...changes },
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof updateInboxChannelInputSchema
  >): Promise<ToolOutput> {
    try {
      const channel = await this.channelService.updateChannel({
        workspaceId,
        channelId: id,
        changes,
      });

      return {
        success: true,
        message: `Inbox channel "${channel.name}" updated`,
        result: toInboxChannelToolResult(channel),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        message: `Failed to update inbox channel: ${message}`,
        error: message,
      };
    }
  }
}
