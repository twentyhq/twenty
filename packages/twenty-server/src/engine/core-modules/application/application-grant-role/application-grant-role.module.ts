import { Module } from '@nestjs/common';

import { ApplicationGrantRoleResolver } from 'src/engine/core-modules/application/application-grant-role/application-grant-role.resolver';
import { ApplicationPermissionsApprovalHookService } from 'src/engine/core-modules/application/application-grant-role/services/application-permissions-approval-hook.service';
import { ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    CacheLockModule,
    FeatureFlagModule,
    WorkspaceCacheModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    ApplicationGrantRoleService,
    ApplicationGrantRoleResolver,
    ApplicationPermissionsApprovalHookService,
  ],
  exports: [ApplicationGrantRoleService],
})
export class ApplicationGrantRoleModule {}
