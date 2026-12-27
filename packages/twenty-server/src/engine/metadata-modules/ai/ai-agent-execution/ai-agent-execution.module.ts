import { ApplicationGrantRoleLookupModule } from 'src/engine/core-modules/application/application-grant-role-lookup/application-grant-role-lookup.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationLookupModule } from 'src/engine/core-modules/application/application-lookup/application-lookup.module';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileUrlModule } from 'src/engine/core-modules/file/file-url/file-url.module';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { PendingWakeUpEntity } from 'src/engine/core-modules/pending-wake-up/entities/pending-wake-up.entity';
import { PendingWakeUpModule } from 'src/engine/core-modules/pending-wake-up/pending-wake-up.module';
import { ToolProviderModule } from 'src/engine/core-modules/tool-provider/tool-provider.module';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { ContinueAgentRunJob } from 'src/engine/metadata-modules/ai/ai-agent-execution/jobs/continue-agent-run.job';
import { DeliverAgentRunOutcomeJob } from 'src/engine/metadata-modules/ai/ai-agent-execution/jobs/deliver-agent-run-outcome.job';
import { RunAgentJob } from 'src/engine/metadata-modules/ai/ai-agent-execution/jobs/run-agent.job';
import { InboxMessagePartResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/resolvers/inbox-message-part.resolver';
import { InboxMessageResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/resolvers/inbox-message.resolver';
import { AiGenerateService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/ai-generate.service';
import { AgentRunResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/resolvers/agent-run.resolver';
import { AgentActorContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import { AgentRunCallerContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-context.service';
import { AgentCallerConversationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-caller-conversation.service';
import { AgentRunCallerHandlerRegistryService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-handler-registry.service';
import { AgentRunPersonaService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-persona.service';
import { AgentRunJobScopeService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-job-scope.service';
import { AgentRunDelegationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-delegation.service';
import { AgentRunConversationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-conversation.service';
import { AgentRunPendingWakeUpHandlerService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-pending-wake-up-handler.service';
import { RunAgentTool } from 'src/engine/metadata-modules/ai/ai-agent-execution/tools/run-agent.tool';
import { AgentRunService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run.service';
import { AgentRunSettlementService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-settlement.service';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { AgentRunContinuationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-continuation.service';
import { AgentRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-runner.service';
import { AgentFileLoaderService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-file-loader.service';
import { AgentFilePartService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-file-part.service';
import { AgentFileRejectionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-file-rejection.service';
import { AgentToolsetService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-toolset.service';
import { AgentRunTurnStarterRegistryService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn-starter-registry.service';
import { AgentRunTurnService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn.service';
import { AgentTurnService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-turn.service';
import { RunAgentAttachmentService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/run-agent-attachment.service';
import { InboxStreamStateModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-stream-state.module';
import { InboxThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread.module';
import { InboxReplyPolicyModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-reply-policy.module';
import { AiAgentRoleModule } from 'src/engine/metadata-modules/ai/ai-agent-role/ai-agent-role.module';
import { AiAgentModule } from 'src/engine/metadata-modules/ai/ai-agent/ai-agent.module';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { InboxThreadLifecycleModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread-lifecycle.module';
import { AiBillingModule } from 'src/engine/metadata-modules/ai/ai-billing/ai-billing.module';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { RunIdentityModule } from 'src/engine/core-modules/run-identity/run-identity.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { SkillModule } from 'src/engine/metadata-modules/skill/skill.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';

@Module({
  imports: [
    ApplicationGrantRoleLookupModule,
    InboxThreadLifecycleModule,
    InboxStreamStateModule,
    InboxThreadModule,
    InboxReplyPolicyModule,
    AgentHistoryModule,
    AiBillingModule,
    AiAgentModule,
    AiAgentRoleModule,
    ApplicationLookupModule,
    FileModule,
    FileUrlModule,
    MetricsModule,
    PendingWakeUpModule,
    UserWorkspaceModule,
    PermissionsModule,
    RunIdentityModule,
    SkillModule,
    ToolProviderModule,
    WorkspaceCacheModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    TypeOrmModule.forFeature([
      AgentEntity,
      FileEntity,
      PendingWakeUpEntity,
      WorkspaceEntity,
    ]),
  ],
  providers: [
    AgentActorContextService,
    AgentCallerConversationService,
    AgentRunCallerContextService,
    AgentRunCallerHandlerRegistryService,
    AgentRunConversationService,
    AgentRunDelegationService,
    AgentRunJobScopeService,
    AgentRunPersonaService,
    AgentRunSuspensionService,
    InboxMessagePartResolver,
    InboxMessageResolver,
    AgentRunResolver,
    AgentRunService,
    RunAgentTool,
    AiGenerateService,
    AgentRunSettlementService,
    AgentRunnerService,
    AgentRunContinuationService,
    AgentFileLoaderService,
    AgentFilePartService,
    AgentFileRejectionService,
    AgentToolsetService,
    AgentRunTurnService,
    AgentRunTurnStarterRegistryService,
    AgentTurnService,
    // continues suspended runs once answered or woken up, on the server and the worker alike
    AgentRunPendingWakeUpHandlerService,
    ContinueAgentRunJob,
    DeliverAgentRunOutcomeJob,
    RunAgentAttachmentService,
    RunAgentJob,
    provideWorkspaceScopedRepository(AgentEntity),
    provideWorkspaceScopedRepository(FileEntity),
    provideWorkspaceScopedRepository(PendingWakeUpEntity),
  ],
  exports: [
    AgentActorContextService,
    AgentCallerConversationService,
    AgentRunCallerContextService,
    AgentRunCallerHandlerRegistryService,
    AgentRunConversationService,
    AgentRunService,
    AgentRunPersonaService,
    AgentRunSuspensionService,
    AgentRunTurnStarterRegistryService,
    AgentRunnerService,
    AgentTurnService,
    AiGenerateService,
    RunAgentAttachmentService,
  ],
})
export class AiAgentExecutionModule {}
