import { Module } from '@nestjs/common';
import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';

import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { InboxStreamStateModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-stream-state.module';
import { InboxThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread.module';
import { InboxReplyContinuationPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-continuation-policy.service';
import { InboxReplyPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-policy.service';
import { AiEvaluationModule } from 'src/engine/metadata-modules/ai/ai-evaluation/ai-evaluation.module';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';

@Module({
  imports: [
    CoreEntityCacheModule,
    InboxStreamStateModule,
    InboxThreadModule,
    AgentHistoryModule,
    AiEvaluationModule,
    UserWorkspaceModule,
  ],
  providers: [InboxReplyContinuationPolicyService, InboxReplyPolicyService],
  exports: [InboxReplyContinuationPolicyService, InboxReplyPolicyService],
})
export class InboxReplyPolicyModule {}
