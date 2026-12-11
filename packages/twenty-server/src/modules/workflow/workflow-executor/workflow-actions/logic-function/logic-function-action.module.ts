import { Module } from '@nestjs/common';

import { LogicFunctionFilesInputModule } from 'src/engine/core-modules/logic-function/logic-function-files-input/logic-function-files-input.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { WorkflowConnectedAccountAccessModule } from 'src/modules/workflow/common/services/workflow-connected-account-access.module';
import { WorkflowExecutionContextModule } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.module';
import { WorkflowRunModule } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.module';
import { LogicFunctionWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/logic-function.workflow-action';

@Module({
  imports: [
    LogicFunctionFilesInputModule,
    WorkflowConnectedAccountAccessModule,
    WorkflowExecutionContextModule,
    WorkflowRunModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [LogicFunctionWorkflowAction],
  exports: [LogicFunctionWorkflowAction],
})
export class LogicFunctionActionModule {}
