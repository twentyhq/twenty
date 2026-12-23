import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CronModule } from 'src/engine/core-modules/cron/cron.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { RunIdentityModule } from 'src/engine/core-modules/run-identity/run-identity.module';
import { ThrottlerModule } from 'src/engine/core-modules/throttler/throttler.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AiAgentExecutionModule } from 'src/engine/metadata-modules/ai/ai-agent-execution/ai-agent-execution.module';
import { AgentCronTriggerCronCommand } from 'src/engine/metadata-modules/ai/ai-agent-trigger/crons/agent-cron-trigger.cron.command';
import { AgentCronTriggerCronJob } from 'src/engine/metadata-modules/ai/ai-agent-trigger/crons/agent-cron-trigger.cron.job';
import { CallAgentDatabaseEventTriggersJob } from 'src/engine/metadata-modules/ai/ai-agent-trigger/jobs/call-agent-database-event-triggers.job';
import { RunAgentTriggerJob } from 'src/engine/metadata-modules/ai/ai-agent-trigger/jobs/run-agent-trigger.job';
import { AgentAppEventTriggerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-app-event-trigger.service';
import { AgentTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-runner.service';
import { AgentTriggerThrottlerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-throttler.service';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { DatabaseEventTriggerConditionModule } from 'src/engine/workspace-event-emitter/database-event-trigger-condition.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AgentEntity, WorkspaceEntity]),
    AiAgentExecutionModule,
    CronModule,
    PermissionsModule,
    RecordShareModule,
    RunIdentityModule,
    ThrottlerModule,
    WorkspaceCacheModule,
    DatabaseEventTriggerConditionModule,
  ],
  providers: [
    provideWorkspaceScopedRepository(AgentEntity),
    AgentCronTriggerCronCommand,
    AgentCronTriggerCronJob,
    AgentAppEventTriggerService,
    AgentTriggerRunnerService,
    AgentTriggerThrottlerService,
    CallAgentDatabaseEventTriggersJob,
    RunAgentTriggerJob,
  ],
  exports: [AgentCronTriggerCronCommand, AgentAppEventTriggerService],
})
export class AiAgentTriggerModule {}
