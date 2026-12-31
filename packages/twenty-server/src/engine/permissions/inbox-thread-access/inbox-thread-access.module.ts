import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { UpgradeStatusModule } from 'src/engine/core-modules/upgrade/upgrade-status.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { SyncInboxThreadRulesJob } from 'src/engine/permissions/internal/inbox-thread-access/jobs/sync-inbox-thread-rules.job';
import { InboxThreadRuleSyncListener } from 'src/engine/permissions/internal/inbox-thread-access/listeners/inbox-thread-rule-sync.listener';
import { InboxRoleWideAccessService } from 'src/engine/permissions/inbox-thread-access/services/inbox-role-wide-access.service';
import { InboxThreadRuleSyncService } from 'src/engine/permissions/inbox-thread-access/services/inbox-thread-rule-sync.service';
import { PrincipalBaseAccessRoleModule } from 'src/engine/permissions/principal-base-access-role/principal-base-access-role.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([WorkspaceEntity]),
    WorkspaceCacheModule,
    CacheLockModule,
    PrincipalBaseAccessRoleModule,
    UpgradeStatusModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    InboxRoleWideAccessService,
    InboxThreadRuleSyncService,
    InboxThreadRuleSyncListener,
    SyncInboxThreadRulesJob,
  ],
  exports: [InboxRoleWideAccessService, InboxThreadRuleSyncService],
})
export class InboxThreadAccessModule {}
