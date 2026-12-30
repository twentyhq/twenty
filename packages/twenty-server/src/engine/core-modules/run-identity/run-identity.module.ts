import { Module } from '@nestjs/common';

import { ApiKeyModule } from 'src/engine/core-modules/api-key/api-key.module';
import { RunIdentityDescriptionService } from 'src/engine/core-modules/run-identity/services/run-identity-description.service';
import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [ApiKeyModule, UserWorkspaceModule, WorkspaceCacheModule],
  providers: [RunIdentityDescriptionService, RunIdentityService],
  exports: [RunIdentityDescriptionService, RunIdentityService],
})
export class RunIdentityModule {}
