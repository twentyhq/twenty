import { Module } from '@nestjs/common';

import { ApiKeyModule } from 'src/engine/core-modules/api-key/api-key.module';
import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';

@Module({
  imports: [
    ApiKeyModule,
    UserWorkspaceModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [RunIdentityService],
  exports: [RunIdentityService],
})
export class RunIdentityModule {}
