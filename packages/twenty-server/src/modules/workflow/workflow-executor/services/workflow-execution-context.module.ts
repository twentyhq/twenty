import { Module } from '@nestjs/common';

import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { RunIdentityModule } from 'src/engine/core-modules/run-identity/run-identity.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { WorkflowRunIdentityService } from 'src/modules/workflow/workflow-executor/services/workflow-run-identity.service';
import { WorkflowRunModule } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.module';

@Module({
  imports: [
    RunIdentityModule,
    WorkflowRunModule,
    WorkspaceCacheModule,
    CoreEntityCacheModule,
    PermissionsModule,
  ],
  providers: [WorkflowExecutionContextService, WorkflowRunIdentityService],
  exports: [WorkflowExecutionContextService, WorkflowRunIdentityService],
})
export class WorkflowExecutionContextModule {}
