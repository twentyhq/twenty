import { Module } from '@nestjs/common';

import { UpgradeStatusModule } from 'src/engine/core-modules/upgrade/upgrade-status.module';
import { WorkspacePoolService } from 'src/engine/core-modules/workspace-pool/services/workspace-pool.service';

@Module({
  imports: [UpgradeStatusModule],
  providers: [WorkspacePoolService],
  exports: [WorkspacePoolService],
})
export class WorkspacePoolModule {}
