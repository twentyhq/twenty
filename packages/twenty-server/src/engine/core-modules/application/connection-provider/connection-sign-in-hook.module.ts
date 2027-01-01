import { Module } from '@nestjs/common';

import { ConnectionSignInHookService } from 'src/engine/core-modules/application/connection-provider/connection-sign-in-hook.service';

@Module({
  providers: [ConnectionSignInHookService],
  exports: [ConnectionSignInHookService],
})
export class ConnectionSignInHookModule {}
