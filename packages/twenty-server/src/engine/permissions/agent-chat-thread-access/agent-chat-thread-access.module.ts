import { Module } from '@nestjs/common';

import { AgentChatThreadAccessSyncListener } from 'src/engine/permissions/agent-chat-thread-access/listeners/agent-chat-thread-access-sync.listener';
import { ChannelVisibilityModule } from 'src/engine/permissions/channel-visibility/channel-visibility.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [ChannelVisibilityModule, WorkspaceCacheModule],
  providers: [AgentChatThreadAccessSyncListener],
})
export class AgentChatThreadAccessModule {}
