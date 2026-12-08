import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { AGENT_CHAT_CHANNEL_SETTINGS_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-channel-settings-access-policy.constant';
import { AgentChatChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel-access.service';
import { AgentChatChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel.service';

const deleteInboxChannelInputSchema = z.object({
  id: z.uuid().describe('Id of the inbox channel to delete'),
  destinationChannelId: z
    .uuid()
    .nullable()
    .optional()
    .describe(
      "Channel to move the deleted channel's conversations to; required when the channel still has conversations",
    ),
});

@DefineTool({
  name: 'delete_inbox_channel',
  isDestructive: true,
  category: ToolCategory.INBOX_CHANNEL,
  accessPolicy: AGENT_CHAT_CHANNEL_SETTINGS_ACCESS_POLICY,
  description: `Delete an inbox channel. Its conversations are kept and move to the destination channel, which is required while it has any. Standard channels cannot be deleted. Requires the AI settings permission.`,
})
export class DeleteInboxChannelTool extends BaseTool<
  typeof deleteInboxChannelInputSchema
> {
  readonly inputSchema = deleteInboxChannelInputSchema;

  constructor(
    private readonly channelService: AgentChatChannelService,
    private readonly channelAccessService: AgentChatChannelAccessService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext, actorMetadata },
  }: ToolExecuteArgs<
    typeof deleteInboxChannelInputSchema
  >): Promise<ToolOutput> {
    // An application token acting for a user carries the member only in the actor metadata
    const workspaceMemberId =
      isDefined(authContext) && isUserAuthContext(authContext)
        ? authContext.workspaceMemberId
        : actorMetadata?.workspaceMemberId;

    if (!isDefined(workspaceMemberId)) {
      return {
        success: false,
        message: 'Failed to delete inbox channel',
        error: 'Only a workspace member can delete an inbox channel.',
      };
    }

    try {
      if (
        isDefined(input.destinationChannelId) &&
        isDefined(authContext) &&
        (isUserAuthContext(authContext) ||
          isApplicationAuthContext(authContext))
      ) {
        await this.channelAccessService.assertCallerChannelAccessOrThrow({
          authContext,
          channelId: input.destinationChannelId,
        });
      }

      await this.channelService.deleteChannel({
        workspaceId,
        workspaceMemberId,
        channelId: input.id,
        destinationChannelId: input.destinationChannelId ?? null,
      });

      return {
        success: true,
        message: `Inbox channel ${input.id} deleted`,
        result: { deletedId: input.id },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        message: `Failed to delete inbox channel: ${message}`,
        error: message,
      };
    }
  }
}
