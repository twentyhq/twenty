import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TypeORMModule } from 'src/database/typeorm/typeorm.module';
import { ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { RecordPositionModule } from 'src/engine/core-modules/record-position/record-position.module';
import { WorkflowVersionEntity } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { CoreWorkflowAccessModule } from 'src/engine/core-modules/workflow/core-workflow-access.module';
import { CoreWorkflowLifecycleWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-lifecycle.workspace-service';
import { CoreWorkflowListService } from 'src/engine/core-modules/workflow/services/core-workflow-list.service';
import { CoreWorkflowMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-mutation.workspace-service';
import { CoreWorkflowRunInsightsService } from 'src/engine/core-modules/workflow/services/core-workflow-run-insights.service';
import { CoreWorkflowRunSummaryService } from 'src/engine/core-modules/workflow/services/core-workflow-run-summary.service';
import { CoreWorkflowStepConnectionInputService } from 'src/engine/core-modules/workflow/services/core-workflow-step-connection-input.service';
import { CoreWorkflowVersionListService } from 'src/engine/core-modules/workflow/services/core-workflow-version-list.service';
import { CoreWorkflowVersionMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-version-mutation.workspace-service';
import { CoreWorkflowVersionRunService } from 'src/engine/core-modules/workflow/services/core-workflow-version-run.service';
import { CoreWorkflowVersionWriteService } from 'src/engine/core-modules/workflow/services/core-workflow-version-write.service';
import { WorkflowCoreModule } from 'src/engine/core-modules/workflow/workflow-core.module';
import { WorkflowVersionCoreModule } from 'src/engine/core-modules/workflow/workflow-version-core.module';
import { CommandMenuItemModule } from 'src/engine/metadata-modules/command-menu-item/command-menu-item.module';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkflowCommonModule } from 'src/modules/workflow/common/workflow-common.module';
import { WorkflowMetadataReadModule } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.module';
import { WorkflowBuilderModule } from 'src/modules/workflow/workflow-builder/workflow-builder.module';
import { WorkflowVersionValidationModule } from 'src/modules/workflow/workflow-builder/workflow-validation/workflow-version-validation.module';
import { WorkflowRunnerModule } from 'src/modules/workflow/workflow-runner/workflow-runner.module';
import { AutomatedTriggerModule } from 'src/modules/workflow/workflow-trigger/automated-trigger/automated-trigger.module';

@Module({
  imports: [
    ApplicationModule,
    CoreWorkflowAccessModule,
    TypeOrmModule.forFeature([
      WorkflowVersionEntity,
      ConnectedAccountEntity,
      ConnectionProviderEntity,
    ]),
    TypeORMModule,
    AutomatedTriggerModule,
    CacheLockModule,
    CommandMenuItemModule,
    RecordPositionModule,
    WorkflowBuilderModule,
    WorkflowCommonModule,
    WorkflowCoreModule,
    WorkflowMetadataReadModule,
    WorkflowRunnerModule,
    WorkflowVersionCoreModule,
    WorkflowVersionValidationModule,
    WorkspaceCacheModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    CoreWorkflowLifecycleWorkspaceService,
    CoreWorkflowListService,
    CoreWorkflowMutationWorkspaceService,
    CoreWorkflowRunSummaryService,
    CoreWorkflowRunInsightsService,
    CoreWorkflowStepConnectionInputService,
    CoreWorkflowVersionListService,
    CoreWorkflowVersionMutationWorkspaceService,
    CoreWorkflowVersionRunService,
    CoreWorkflowVersionWriteService,
    provideWorkspaceScopedRepository(ConnectionProviderEntity),
    provideWorkspaceScopedRepository(WorkflowVersionEntity),
    provideWorkspaceScopedRepository(WorkflowEntity),
  ],
  exports: [
    CoreWorkflowLifecycleWorkspaceService,
    CoreWorkflowListService,
    CoreWorkflowMutationWorkspaceService,
    CoreWorkflowRunSummaryService,
    CoreWorkflowRunInsightsService,
    CoreWorkflowVersionListService,
    CoreWorkflowVersionMutationWorkspaceService,
    CoreWorkflowVersionRunService,
    CoreWorkflowVersionWriteService,
  ],
})
export class CoreWorkflowServicesModule {}
