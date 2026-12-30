import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CronModule } from 'src/engine/core-modules/cron/cron.module';
import { LogicFunctionTriggerModule } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-trigger.module';
import { TriggerCronCommand } from 'src/engine/core-modules/trigger/crons/trigger-cron.command';
import { TriggerCronJob } from 'src/engine/core-modules/trigger/crons/trigger-cron.job';
import { DispatchRecordEventTriggersJob } from 'src/engine/core-modules/trigger/jobs/dispatch-record-event-triggers.job';
import { DispatchStandardEventTriggersJob } from 'src/engine/core-modules/trigger/jobs/dispatch-standard-event-triggers.job';
import { DispatchWorkspaceCronTriggersJob } from 'src/engine/core-modules/trigger/jobs/dispatch-workspace-cron-triggers.job';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AiAgentTriggerModule } from 'src/engine/metadata-modules/ai/ai-agent-trigger/ai-agent-trigger.module';
import { StandardEventAccessModule } from 'src/engine/metadata-modules/event-metadata/standard-event-access.module';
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
    StandardEventAccessModule,
    WorkspaceCacheModule,
    DatabaseEventTriggerConditionModule,
    LogicFunctionTriggerModule,
    AiAgentTriggerModule,
    AutomatedTriggerModule,
    AiConversationTriggerModule,
  ],
  providers: [
    TriggerDispatchWorkspaceService,
    DispatchRecordEventTriggersJob,
    DispatchStandardEventTriggersJob,
    DispatchWorkspaceCronTriggersJob,
    TriggerCronJob,
    TriggerCronCommand,
  ],
  exports: [TriggerDispatchWorkspaceService, TriggerCronCommand],
})
export class TriggerModule {}
