import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { LogicFunctionExecutorModule } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.module';
import { DeleteReplacedLogicFunctionLambdasCommand } from 'src/engine/core-modules/logic-function/logic-function-lambda-migration/commands/delete-replaced-logic-function-lambdas.command';
import { RestoreLogicFunctionLambdasCommand } from 'src/engine/core-modules/logic-function/logic-function-lambda-migration/commands/restore-logic-function-lambdas.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    LogicFunctionExecutorModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
  ],
  providers: [
    DeleteReplacedLogicFunctionLambdasCommand,
    RestoreLogicFunctionLambdasCommand,
  ],
})
export class LogicFunctionLambdaMigrationModule {}
