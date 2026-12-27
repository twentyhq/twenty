import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { SyncChannelVisibilityRulesJob } from 'src/engine/permissions/internal/channel-visibility/jobs/sync-channel-visibility-rules.job';
import { ChannelVisibilityRuleSyncListener } from 'src/engine/permissions/internal/channel-visibility/listeners/channel-visibility-rule-sync.listener';
import { ChannelVisibilityResolver } from 'src/engine/permissions/internal/channel-visibility/resolvers/channel-visibility.resolver';
import { CalendarChannelRuleSyncService } from 'src/engine/permissions/internal/channel-visibility/services/calendar-channel-rule-sync.service';
import { ChannelVisibilityBypassService } from 'src/engine/permissions/internal/channel-visibility/services/channel-visibility-bypass.service';
import { ChannelVisibilityRoleWideAccessRevokeService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-role-wide-access-revoke.service';
import { ChannelVisibilityRuleSyncService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync.service';
import { ChannelVisibilityRuleSyncSchedulerService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync-scheduler.service';
import { MessageChannelRuleSyncService } from 'src/engine/permissions/internal/channel-visibility/services/message-channel-rule-sync.service';
import { PrincipalBaseAccessRoleModule } from 'src/engine/permissions/principal-base-access-role/principal-base-access-role.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MessageChannelEntity,
      CalendarChannelEntity,
      WorkspaceEntity,
    ]),
    WorkspaceCacheModule,
    CacheLockModule,
    PrincipalBaseAccessRoleModule,
    WorkspaceMigrationModule,
    ApplicationModule,
  ],
  providers: [
    ChannelVisibilityRuleSyncSchedulerService,
    MessageChannelRuleSyncService,
    CalendarChannelRuleSyncService,
    ChannelVisibilityRuleSyncService,
    ChannelVisibilityRuleSyncListener,
    SyncChannelVisibilityRulesJob,
    ChannelVisibilityBypassService,
    ChannelVisibilityResolver,
    ChannelVisibilityRoleWideAccessRevokeService,
  ],
  exports: [
    ChannelVisibilityRoleWideAccessRevokeService,
    ChannelVisibilityRuleSyncService,
    ChannelVisibilityRuleSyncSchedulerService,
  ],
})
export class ChannelVisibilityModule {}
