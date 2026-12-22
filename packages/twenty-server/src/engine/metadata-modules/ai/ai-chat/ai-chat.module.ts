import { ApplicationGrantRoleLookupModule } from 'src/engine/core-modules/application/application-grant-role-lookup/application-grant-role-lookup.module';
import { InboxReplyPolicyModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-reply-policy.module';
import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { InboxStreamClaimService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-claim.service';
import { InboxMemberMessagePartsService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-parts.service';
import { InboxMemberMessageWriterService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-writer.service';
import { InboxMemberMessageReplayService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-replay.service';
import { InboxMemberMessageSenderService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-sender.service';
import { AiFrontComponentModule } from 'src/engine/metadata-modules/ai/ai-front-component/ai-front-component.module';
import { AssistantTurnService } from 'src/engine/metadata-modules/ai/ai-chat/services/assistant-turn.service';
import { InboxMemberConversationCallerService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-conversation-caller.service';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { InboxStreamStateModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-stream-state.module';
import { InboxThreadLifecycleModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread-lifecycle.module';
import { InboxThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread.module';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { UsageLimitModule } from 'src/engine/core-modules/usage-limit/usage-limit.module';
import { AiChatUsageService } from 'src/engine/metadata-modules/ai/ai-chat/services/ai-chat-usage.service';
import { AiChatUsageResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/ai-chat-usage.resolver';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CoreCommonApiModule } from 'src/engine/api/common/core-common-api.module';
import { RecordCrudModule } from 'src/engine/core-modules/record-crud/record-crud.module';
import { BillingModule } from 'src/engine/core-modules/billing/billing.module';
import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { ToolProviderModule } from 'src/engine/core-modules/tool-provider/tool-provider.module';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AiAgentExecutionModule } from 'src/engine/metadata-modules/ai/ai-agent-execution/ai-agent-execution.module';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { AiBillingModule } from 'src/engine/metadata-modules/ai/ai-billing/ai-billing.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { SkillModule } from 'src/engine/metadata-modules/skill/skill.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

import { AgentInboxProposalService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox-proposal.service';
import { ContinueInboxThreadBulkActionJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/continue-inbox-thread-bulk-action.job';
import { FlushQueuedInboxMessagesJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/flush-queued-inbox-messages.job';
import { StreamInboxJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/stream-inbox.job';
import { InboxResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox.resolver';
import { InboxThreadResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-thread.resolver';
import { InboxChannelResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-channel.resolver';
import { InboxThreadParticipantResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-thread-participant.resolver';
import { InboxThreadBulkActionResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-thread-bulk-action.resolver';
import { InboxThreadBulkActionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-bulk-action.service';
import { InboxThreadFilterService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-filter.service';
import { InboxMessageReactionResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-message-reaction.resolver';
import { InboxMessageReactionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-message-reaction.service';
import { InboxHistoryResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-history.resolver';
import { InboxSubscriptionResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-subscription.resolver';
import { AgentInboxResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-inbox.resolver';
import { WorkspaceSetupChatResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/workspace-setup-chat.resolver';
import { WorkspaceSetupChatService } from 'src/engine/metadata-modules/ai/ai-chat/services/workspace-setup-chat.service';
import { InboxStreamingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-streaming.service';
import { InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { InboxConversationAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-conversation-access.service';
import { InboxQueueService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-queue.service';
import { InboxTurnPreflightService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-turn-preflight.service';
import { AgentTitleGenerationService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-title-generation.service';
import { ChatExecutionService } from 'src/engine/metadata-modules/ai/ai-chat/services/chat-execution.service';
import { MessagePruningService } from 'src/engine/metadata-modules/ai/ai-chat/services/message-pruning.service';
import { SystemPromptBuilderService } from 'src/engine/metadata-modules/ai/ai-chat/services/system-prompt-builder.service';
import { AgentInboxThreadResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-inbox-thread.resolver';
import { InboxAttentionPreferencesResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-attention-preferences.resolver';
import { InboxAttentionResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-attention.resolver';
import { InboxAttentionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-attention.service';
import { AgentInboxAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox-access.service';
import { TabPresenceModule } from 'src/engine/core-modules/tab-presence/tab-presence.module';
import { WebPushModule } from 'src/engine/core-modules/web-push/web-push.module';
import { InboxWebPushNotificationListener } from 'src/engine/metadata-modules/ai/ai-chat/listeners/inbox-web-push-notification.listener';
import { SendInboxWebPushNotificationsJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/send-inbox-web-push-notifications.job';
import { InboxWebPushNotificationService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-web-push-notification.service';

@Module({
  imports: [
    ApplicationGrantRoleLookupModule,
    CoreCommonApiModule,
    RecordCrudModule,
    CoreEntityCacheModule,
    InboxStreamStateModule,
    InboxThreadLifecycleModule,
    InboxThreadModule,
    InboxReplyPolicyModule,
    AgentHistoryModule,
    UsageLimitModule,
    TypeOrmModule.forFeature([FileEntity, WorkspaceEntity]),
    AiAgentExecutionModule,
    BillingModule,
    FeatureFlagModule,
    FileModule,
    PermissionsModule,
    SkillModule,
    WorkspaceCacheModule,
    WorkspaceDomainsModule,
    UserWorkspaceModule,
    AiBillingModule,
    MetricsModule,
    ToolProviderModule,
    AiFrontComponentModule,
    WebPushModule,
    TabPresenceModule,
  ],
  providers: [
    InboxWebPushNotificationService,
    InboxWebPushNotificationListener,
    SendInboxWebPushNotificationsJob,
    InboxActorService,
    AiChatUsageService,
    AiChatUsageResolver,
    InboxResolver,
    InboxThreadResolver,
    InboxHistoryResolver,
    InboxChannelResolver,
    InboxThreadParticipantResolver,
    InboxThreadBulkActionResolver,
    InboxThreadBulkActionService,
    ContinueInboxThreadBulkActionJob,
    InboxThreadFilterService,
    InboxMessageReactionResolver,
    InboxMessageReactionService,
    InboxSubscriptionResolver,
    WorkspaceSetupChatResolver,
    AgentInboxResolver,
    AgentInboxProposalService,
    InboxQueueService,
    InboxMemberMessageReplayService,
    InboxMemberMessageSenderService,
    InboxMemberMessageWriterService,
    InboxMemberMessagePartsService,
    InboxStreamClaimService,

    InboxConversationAccessService,
    InboxService,
    InboxStreamingService,
    InboxTurnPreflightService,
    WorkspaceSetupChatService,
    AgentTitleGenerationService,
    ChatExecutionService,
    MessagePruningService,
    FlushQueuedInboxMessagesJob,
    StreamInboxJob,
    AssistantTurnService,
    InboxMemberConversationCallerService,
    SystemPromptBuilderService,
    provideWorkspaceScopedRepository(FileEntity),
    AgentInboxThreadResolver,
    AgentInboxAccessService,
    InboxAttentionPreferencesResolver,
    InboxAttentionResolver,
    InboxAttentionService,
  ],
  exports: [
    InboxThreadModule,
    InboxActorService,
    InboxMemberConversationCallerService,
  ],
})
export class AiChatModule {}
