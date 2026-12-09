import { Module } from '@nestjs/common';

import { FileModule } from 'src/engine/core-modules/file/file.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { WorkflowExecutionContextModule } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.module';
import { LogicFunctionActionFileInputService } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/services/logic-function-action-file-input.service';
import { LogicFunctionWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/logic-function.workflow-action';

@Module({
  imports: [
    FileModule,
    WorkflowExecutionContextModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [LogicFunctionWorkflowAction, LogicFunctionActionFileInputService],
  exports: [LogicFunctionWorkflowAction],
})
export class LogicFunctionActionModule {}
