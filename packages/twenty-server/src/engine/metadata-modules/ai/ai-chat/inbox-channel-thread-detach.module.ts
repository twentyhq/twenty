import { Module } from '@nestjs/common';

import { InboxChannelThreadDetachService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-thread-detach.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [WorkspaceCacheModule],
  providers: [InboxChannelThreadDetachService],
  exports: [InboxChannelThreadDetachService],
})
export class InboxChannelThreadDetachModule {}
