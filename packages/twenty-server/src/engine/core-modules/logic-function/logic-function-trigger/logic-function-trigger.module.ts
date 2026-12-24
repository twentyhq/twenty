import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { CronModule } from 'src/engine/core-modules/cron/cron.module';
import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { EventLogEmitterModule } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.module';
import { ApplicationLifecycleHookJob } from 'src/engine/core-modules/logic-function/logic-function-trigger/jobs/application-lifecycle-hook.job';
import { LogicFunctionTriggerJob } from 'src/engine/core-modules/logic-function/logic-function-trigger/jobs/logic-function-trigger.job';
import { LogicFunctionFailedJobListener } from 'src/engine/core-modules/logic-function/logic-function-trigger/listeners/logic-function-failed-job.listener';
import { LogicFunctionJobRunnerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-job-runner.service';
import { CronTriggerCronCommand } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/cron/cron-trigger.cron.command';
import { CronTriggerCronJob } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/cron/cron-trigger.cron.job';
import { AppEventTriggerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/app-event/app-event-trigger.service';
import { CallDatabaseEventTriggerJobsJob } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/database-event/call-database-event-trigger-jobs.job';
import { LogicFunctionTriggerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-trigger.service';
import { RouteTriggerIpThrottlerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/route-trigger-ip-throttler.service';
import { RouteTriggerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/route-trigger.service';
import { ThrottlerModule } from 'src/engine/core-modules/throttler/throttler.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { LogicFunctionEntity } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { DatabaseEventTriggerConditionModule } from 'src/engine/workspace-event-emitter/database-event-trigger-condition.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([LogicFunctionEntity, WorkspaceEntity]),
    TokenModule,
    WorkspaceDomainsModule,
    WorkspaceCacheModule,
    DatabaseEventTriggerConditionModule,
    CronModule,
    EventLogEmitterModule,
    PermissionsModule,
    RecordShareModule,
    ThrottlerModule,
  ],
  providers: [
    provideWorkspaceScopedRepository(LogicFunctionEntity),
    LogicFunctionTriggerJob,
    ApplicationLifecycleHookJob,
    LogicFunctionJobRunnerService,
    LogicFunctionFailedJobListener,
    CronTriggerCronJob,
    CronTriggerCronCommand,
    CallDatabaseEventTriggerJobsJob,
    AppEventTriggerService,
    LogicFunctionTriggerService,
    RouteTriggerIpThrottlerService,
    RouteTriggerService,
  ],
  exports: [
    AppEventTriggerService,
    CronTriggerCronCommand,
    LogicFunctionTriggerService,
    RouteTriggerService,
  ],
})
export class LogicFunctionTriggerModule {}
