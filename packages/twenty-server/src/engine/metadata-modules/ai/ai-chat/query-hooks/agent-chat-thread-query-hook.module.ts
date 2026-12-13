import { Module } from '@nestjs/common';

import { AgentChatThreadLifecycleModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-thread-lifecycle.module';
import { AgentChatThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-thread.module';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { InboxThreadCreateManyPreQueryHook } from 'src/engine/metadata-modules/ai/ai-chat/query-hooks/inbox-thread-create-many.pre-query.hook';
import { InboxThreadCreateOnePreQueryHook } from 'src/engine/metadata-modules/ai/ai-chat/query-hooks/inbox-thread-create-one.pre-query.hook';
import { InboxThreadCreateManyPostQueryHook } from 'src/engine/metadata-modules/ai/ai-chat/query-hooks/inbox-thread-create-many.post-query.hook';
import { InboxThreadCreateOnePostQueryHook } from 'src/engine/metadata-modules/ai/ai-chat/query-hooks/inbox-thread-create-one.post-query.hook';
import { InboxThreadDeleteManyPostQueryHook } from 'src/engine/metadata-modules/ai/ai-chat/query-hooks/inbox-thread-delete-many.post-query.hook';
import { InboxThreadDeleteOnePostQueryHook } from 'src/engine/metadata-modules/ai/ai-chat/query-hooks/inbox-thread-delete-one.post-query.hook';

@Module({
  imports: [
    AgentChatThreadLifecycleModule,
    AgentChatThreadModule,
    AgentHistoryModule,
  ],
  providers: [
    InboxThreadCreateOnePreQueryHook,
    InboxThreadCreateManyPreQueryHook,
    InboxThreadCreateOnePostQueryHook,
    InboxThreadCreateManyPostQueryHook,
    InboxThreadDeleteOnePostQueryHook,
    InboxThreadDeleteManyPostQueryHook,
  ],
})
export class AgentChatThreadQueryHookModule {}
