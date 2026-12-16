import { Module } from '@nestjs/common';

import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkflowMetadataReadModule } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.module';
import { WorkflowVersionValidationWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-validation/workflow-version-validation.workspace-service';
import { CodeStepRunnerModule } from 'src/modules/workflow/workflow-executor/workflow-actions/code/code-step-runner.module';

@Module({
  imports: [
    WorkflowMetadataReadModule,
    WorkspaceCacheModule,
    CodeStepRunnerModule,
  ],
  providers: [WorkflowVersionValidationWorkspaceService],
  exports: [WorkflowVersionValidationWorkspaceService],
})
export class WorkflowVersionValidationModule {}
