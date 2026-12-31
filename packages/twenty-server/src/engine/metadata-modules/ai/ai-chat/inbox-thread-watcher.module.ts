import { Module } from '@nestjs/common';

import { InboxThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread.module';
import { InboxThreadWatcherBroadcastService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-watcher-broadcast.service';
import { InboxThreadWatcherRegistryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-watcher-registry.service';

@Module({
  imports: [InboxThreadModule],
  providers: [
    InboxThreadWatcherRegistryService,
    InboxThreadWatcherBroadcastService,
  ],
  exports: [
    InboxThreadWatcherRegistryService,
    InboxThreadWatcherBroadcastService,
  ],
})
export class InboxThreadWatcherModule {}
