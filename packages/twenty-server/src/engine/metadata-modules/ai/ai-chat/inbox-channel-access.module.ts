import { Module } from '@nestjs/common';

import { InboxChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-access.service';
import { InboxChannelModule } from 'src/engine/metadata-modules/inbox-channel/inbox-channel.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [InboxChannelModule, PermissionsModule, WorkspaceCacheModule],
  providers: [InboxChannelAccessService],
  exports: [InboxChannelAccessService],
})
export class InboxChannelAccessModule {}
