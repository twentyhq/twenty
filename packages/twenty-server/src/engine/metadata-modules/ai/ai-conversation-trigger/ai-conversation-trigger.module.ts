import { Module } from '@nestjs/common';

import { ThrottlerModule } from 'src/engine/core-modules/throttler/throttler.module';
import { AiChatModule } from 'src/engine/metadata-modules/ai/ai-chat/ai-chat.module';
import { RunConversationTriggerJob } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/jobs/run-conversation-trigger.job';
import { ConversationTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/services/conversation-trigger-runner.service';
import { ConversationTriggerTargetService } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/services/conversation-trigger-target.service';
import { ConversationTriggerModule } from 'src/engine/metadata-modules/trigger/conversation-trigger.module';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    AiChatModule,
    ConversationTriggerModule,
    ThrottlerModule,
    UserWorkspaceModule,
    WorkspaceCacheModule,
  ],
  providers: [
    ConversationTriggerRunnerService,
    ConversationTriggerTargetService,
    RunConversationTriggerJob,
  ],
  exports: [ConversationTriggerTargetService],
})
export class AiConversationTriggerModule {}
