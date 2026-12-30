import { Module } from '@nestjs/common';

import { ApiKeyModule } from 'src/engine/core-modules/api-key/api-key.module';
import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';

@Module({
  imports: [ApiKeyModule, UserWorkspaceModule],
  providers: [RunIdentityService],
  exports: [RunIdentityService],
})
export class RunIdentityModule {}
