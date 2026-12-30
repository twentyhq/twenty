import { Module } from '@nestjs/common';

import { ApiKeyModule } from 'src/engine/core-modules/api-key/api-key.module';
import { RunIdentityDescriptionService } from 'src/engine/core-modules/run-identity/services/run-identity-description.service';
import { RunIdentityHolderService } from 'src/engine/core-modules/run-identity/services/run-identity-holder.service';
import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    ApiKeyModule,
    PermissionsModule,
    UserWorkspaceModule,
    WorkspaceCacheModule,
  ],
  providers: [
    RunIdentityDescriptionService,
    RunIdentityHolderService,
    RunIdentityService,
  ],
  exports: [
    RunIdentityDescriptionService,
    RunIdentityHolderService,
    RunIdentityService,
  ],
})
export class RunIdentityModule {}
