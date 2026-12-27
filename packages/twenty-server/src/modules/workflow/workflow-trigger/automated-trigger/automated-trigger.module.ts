import { WorkflowVersionCoreModule } from 'src/engine/core-modules/workflow/workflow-version-core.module';
import { Module } from '@nestjs/common';

import { WorkflowCoreModule } from 'src/engine/core-modules/workflow/workflow-core.module';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { CronModule } from 'src/engine/core-modules/cron/cron.module';
import { TriggerRowsReadinessModule } from 'src/engine/core-modules/trigger/trigger-rows-readiness.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkflowCommonModule } from 'src/modules/workflow/common/workflow-common.module';
import { WorkflowRecordEventRelationEnricherWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-record-event-relation-enricher.workspace-service';
import { WorkflowTriggerTargetWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-trigger-target.workspace-service';
import { WorkflowRunnerModule } from 'src/modules/workflow/workflow-runner/workflow-runner.module';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

@Module({
  imports: [
    ApplicationModule,
    CoreEntityCacheModule,
    WorkflowVersionCoreModule,
    WorkflowCoreModule,
    TypeOrmModule.forFeature([WorkspaceEntity]),
    CronModule,
    PermissionsModule,
    RecordShareModule,
    TriggerRowsReadinessModule,
    WorkflowCommonModule,
    WorkflowRunnerModule,
    WorkspaceCacheModule,
  ],
  providers: [
    WorkflowTriggerDispatchWorkspaceService,
    WorkflowRecordEventRelationEnricherWorkspaceService,
    WorkflowTriggerTargetWorkspaceService,
  ],
  exports: [WorkflowTriggerTargetWorkspaceService],
})
export class AutomatedTriggerModule {}
