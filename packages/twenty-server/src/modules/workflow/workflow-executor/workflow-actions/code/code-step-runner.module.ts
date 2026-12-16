import { Module } from '@nestjs/common';

import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { LogicFunctionResourceModule } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.module';
import { CodeStepRunnerService } from 'src/modules/workflow/workflow-executor/workflow-actions/code/services/code-step-runner.service';

@Module({
  imports: [CacheLockModule, LogicFunctionResourceModule],
  providers: [CodeStepRunnerService],
  exports: [CodeStepRunnerService],
})
export class CodeStepRunnerModule {}
