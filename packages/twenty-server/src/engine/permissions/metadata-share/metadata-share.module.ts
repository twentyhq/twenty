/* @license Enterprise */

import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { ChannelVisibilityModule } from 'src/engine/permissions/channel-visibility/channel-visibility.module';
import { MetadataSharingResolver } from 'src/engine/permissions/internal/metadata-share/resolvers/metadata-sharing.resolver';
import { SharedItemsResolver } from 'src/engine/permissions/internal/metadata-share/resolvers/shared-items.resolver';
import { MetadataSharingService } from 'src/engine/permissions/internal/metadata-share/services/metadata-sharing.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    CacheLockModule,
    ChannelVisibilityModule,
    PermissionsModule,
    WorkspaceCacheModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    MetadataSharingService,
    MetadataSharingResolver,
    SharedItemsResolver,
  ],
})
export class MetadataShareModule {}
