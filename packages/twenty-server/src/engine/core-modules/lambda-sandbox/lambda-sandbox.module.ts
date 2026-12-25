import { Module } from '@nestjs/common';

import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { LambdaSandboxDriverFactory } from 'src/engine/core-modules/lambda-sandbox/lambda-sandbox-driver.factory';
import { LambdaSandboxService } from 'src/engine/core-modules/lambda-sandbox/services/lambda-sandbox.service';
import { LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';

@Module({
  imports: [CacheLockModule],
  providers: [
    LambdaSandboxService,
    LambdaSandboxDriverFactory,
    LambdaNetworkService,
  ],
  exports: [LambdaSandboxService],
})
export class LambdaSandboxModule {}
