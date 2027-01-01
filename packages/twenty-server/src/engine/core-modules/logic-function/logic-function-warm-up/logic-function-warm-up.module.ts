import { Module } from '@nestjs/common';

import { LogicFunctionWarmUpService } from 'src/engine/core-modules/logic-function/logic-function-warm-up/logic-function-warm-up.service';

@Module({
  providers: [LogicFunctionWarmUpService],
  exports: [LogicFunctionWarmUpService],
})
export class LogicFunctionWarmUpModule {}
