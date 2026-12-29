import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CronModule } from 'src/engine/core-modules/cron/cron.module';
import { LogicFunctionTriggerModule } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-trigger.module';
import { AgentCronTriggerCronJob } from 'src/engine/core-modules/trigger/crons/agent-cron-trigger.cron.job';
import { CronTriggerCronJob } from 'src/engine/core-modules/trigger/crons/cron-trigger.cron.job';
import { TriggerCronCommand } from 'src/engine/core-modules/trigger/crons/trigger-cron.command';
import { TriggerCronJob } from 'src/engine/core-modules/trigger/crons/trigger-cron.job';
import { WorkflowCronTriggerCronJob } from 'src/engine/core-modules/trigger/crons/workflow-cron-trigger.cron.job';
import { CallAgentDatabaseEventTriggersJob } from 'src/engine/core-modules/trigger/jobs/call-agent-database-event-triggers.job';
import { CallDatabaseEventTriggerJobsJob } from 'src/engine/core-modules/trigger/jobs/call-database-event-trigger-jobs.job';
import { DispatchRecordEventTriggersJob } from 'src/engine/core-modules/trigger/jobs/dispatch-record-event-triggers.job';
import { DispatchWorkspaceCronTriggersJob } from 'src/engine/core-modules/trigger/jobs/dispatch-workspace-cron-triggers.job';
import { RecordEventTriggerListener } from 'src/engine/core-modules/trigger/listeners/record-event-trigger.listener';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AiAgentTriggerModule } from 'src/engine/metadata-modules/ai/ai-agent-trigger/ai-agent-trigger.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { AiConversationTriggerModule } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/ai-conversation-trigger.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { DatabaseEventTriggerConditionModule } from 'src/engine/workspace-event-emitter/database-event-trigger-condition.module';
import { AutomatedTriggerModule } from 'src/modules/workflow/workflow-trigger/automated-trigger/automated-trigger.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([WorkspaceEntity]),
    CronModule,
    UserWorkspaceModule,
    PermissionsModule,
    RecordShareModule,
    WorkspaceCacheModule,
    DatabaseEventTriggerConditionModule,
    LogicFunctionTriggerModule,
    AiAgentTriggerModule,
    AutomatedTriggerModule,
    AiConversationTriggerModule,
  ],
  providers: [
    TriggerDispatchWorkspaceService,
    RecordEventTriggerListener,
    DispatchRecordEventTriggersJob,
    DispatchWorkspaceCronTriggersJob,
    CallDatabaseEventTriggerJobsJob,
    CallAgentDatabaseEventTriggersJob,
    TriggerCronJob,
    TriggerCronCommand,
    CronTriggerCronJob,
    AgentCronTriggerCronJob,
    WorkflowCronTriggerCronJob,
  ],
  exports: [TriggerDispatchWorkspaceService, TriggerCronCommand],
})
export class TriggerModule {}
