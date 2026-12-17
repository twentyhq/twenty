import { Module } from '@nestjs/common';

import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { IsolatedFunctionDriverFactory } from 'src/engine/core-modules/isolated-function/isolated-function-driver.factory';
import { IsolatedFunctionService } from 'src/engine/core-modules/isolated-function/services/isolated-function.service';
import { LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';

@Module({
  imports: [CacheLockModule],
  providers: [
    IsolatedFunctionService,
    IsolatedFunctionDriverFactory,
    LambdaNetworkService,
  ],
  exports: [IsolatedFunctionService],
})
export class IsolatedFunctionModule {}
