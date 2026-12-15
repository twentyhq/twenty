import { Module } from '@nestjs/common';

import { InboxThreadLifecycleListener } from 'src/engine/metadata-modules/ai/ai-chat/listeners/inbox-thread-lifecycle.listener';
import { InboxThreadLifecycleService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-lifecycle.service';
import { InboxThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-record-event.service';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

// separate from AiChatModule so the record API's query hooks avoid its tool and workflow dependencies
@Module({
  imports: [AgentHistoryModule, WorkspaceCacheModule],
  providers: [
    InboxThreadLifecycleListener,
    InboxThreadLifecycleService,
    InboxThreadRecordEventService,
  ],
  exports: [InboxThreadLifecycleService, InboxThreadRecordEventService],
})
export class InboxThreadLifecycleModule {}
