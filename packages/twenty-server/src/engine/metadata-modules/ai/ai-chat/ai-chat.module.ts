import { ApplicationGrantRoleLookupModule } from 'src/engine/core-modules/application/application-grant-role-lookup/application-grant-role-lookup.module';
import { AgentChatReplyPolicyModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-reply-policy.module';
import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { AgentChatStreamClaimService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-stream-claim.service';
import { AgentChatMemberMessagePartsService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-member-message-parts.service';
import { AgentChatMemberMessageWriterService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-member-message-writer.service';
import { AgentChatMemberMessageReplayService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-member-message-replay.service';
import { AgentChatMemberMessageSenderService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-member-message-sender.service';
import { AiFrontComponentModule } from 'src/engine/metadata-modules/ai/ai-front-component/ai-front-component.module';
import { AgentChatActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-actor.service';
import { AgentChatStreamStateModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-stream-state.module';
import { AgentChatThreadLifecycleModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-thread-lifecycle.module';
import { AgentChatAccessSwitchModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-access-switch.module';
import { AgentChatThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-thread.module';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { UsageLimitModule } from 'src/engine/core-modules/usage-limit/usage-limit.module';
import { AiChatUsageService } from 'src/engine/metadata-modules/ai/ai-chat/services/ai-chat-usage.service';
import { AiChatUsageResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/ai-chat-usage.resolver';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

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
import { FlushQueuedAgentChatMessagesJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/flush-queued-agent-chat-messages.job';
import { StreamAgentChatJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/stream-agent-chat.job';
import { AgentChatResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-chat.resolver';
import { AgentChatThreadResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-chat-thread.resolver';
import { AgentChatChannelResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-chat-channel.resolver';
import { AgentChatThreadParticipantResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-chat-thread-participant.resolver';
import { AgentChatMessageReactionResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-chat-message-reaction.resolver';
import { AgentChatMessageReactionService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-message-reaction.service';
import { AgentChatHistoryResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-chat-history.resolver';
import { AgentChatSubscriptionResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-chat-subscription.resolver';
import { AgentInboxResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-inbox.resolver';
import { WorkspaceSetupChatResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/workspace-setup-chat.resolver';
import { WorkspaceSetupChatService } from 'src/engine/metadata-modules/ai/ai-chat/services/workspace-setup-chat.service';
import { AgentChatStreamingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-streaming.service';
import { AgentChatService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat.service';
import { AgentChatConversationAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-conversation-access.service';
import { AgentChatQueueService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-queue.service';
import { AgentChatTurnPreflightService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-turn-preflight.service';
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
import { AgentChatWebPushNotificationListener } from 'src/engine/metadata-modules/ai/ai-chat/listeners/agent-chat-web-push-notification.listener';
import { SendAgentChatWebPushNotificationsJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/send-agent-chat-web-push-notifications.job';
import { AgentChatWebPushNotificationService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-web-push-notification.service';

@Module({
  imports: [
    ApplicationGrantRoleLookupModule,
    CoreEntityCacheModule,
    // TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
    AgentChatAccessSwitchModule,
    AgentChatStreamStateModule,
    AgentChatThreadLifecycleModule,
    AgentChatThreadModule,
    AgentChatReplyPolicyModule,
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
    AgentChatWebPushNotificationService,
    AgentChatWebPushNotificationListener,
    SendAgentChatWebPushNotificationsJob,
    AgentChatActorService,
    AiChatUsageService,
    AiChatUsageResolver,
    AgentChatResolver,
    AgentChatThreadResolver,
    AgentChatHistoryResolver,
    AgentChatChannelResolver,
    AgentChatThreadParticipantResolver,
    AgentChatMessageReactionResolver,
    AgentChatMessageReactionService,
    AgentChatSubscriptionResolver,
    WorkspaceSetupChatResolver,
    AgentInboxResolver,
    AgentInboxProposalService,
    AgentChatQueueService,
    AgentChatMemberMessageReplayService,
    AgentChatMemberMessageSenderService,
    AgentChatMemberMessageWriterService,
    AgentChatMemberMessagePartsService,
    AgentChatStreamClaimService,

    AgentChatConversationAccessService,
    AgentChatService,
    AgentChatStreamingService,
    AgentChatTurnPreflightService,
    WorkspaceSetupChatService,
    AgentTitleGenerationService,
    ChatExecutionService,
    MessagePruningService,
    FlushQueuedAgentChatMessagesJob,
    StreamAgentChatJob,
    SystemPromptBuilderService,
    provideWorkspaceScopedRepository(FileEntity),
    AgentInboxThreadResolver,
    AgentInboxAccessService,
    InboxAttentionPreferencesResolver,
    InboxAttentionResolver,
    InboxAttentionService,
  ],
  exports: [
    AgentChatThreadModule,
    AgentChatActorService,
    AgentChatQueueService,
    AgentChatService,
    AgentChatStreamingService,
    AgentChatTurnPreflightService,
  ],
})
export class AiChatModule {}
