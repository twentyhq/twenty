import { Module } from '@nestjs/common';

import { AgentChatThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-thread.module';
import { AttachConversationToRecordsTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/attach-conversation-to-records.tool';
import { CreateInboxChannelTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/create-inbox-channel.tool';
import { DeleteInboxChannelTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/delete-inbox-channel.tool';
import { ListInboxChannelsTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/list-inbox-channels.tool';
import { UpdateInboxChannelTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/update-inbox-channel.tool';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [AgentChatThreadModule, PermissionsModule],
  providers: [
    AttachConversationToRecordsTool,
    ListInboxChannelsTool,
    CreateInboxChannelTool,
    UpdateInboxChannelTool,
    DeleteInboxChannelTool,
  ],
})
export class AgentChatToolsModule {}
