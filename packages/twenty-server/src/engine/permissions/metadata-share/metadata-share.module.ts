/* @license Enterprise */

import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { ChannelVisibilityModule } from 'src/engine/permissions/channel-visibility/channel-visibility.module';
import { MetadataSharingResolver } from 'src/engine/permissions/internal/metadata-share/resolvers/metadata-sharing.resolver';
import { MetadataSharingService } from 'src/engine/permissions/internal/metadata-share/services/metadata-sharing.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    ChannelVisibilityModule,
    WorkspaceCacheModule,
    WorkspaceMigrationModule,
  ],
  providers: [MetadataSharingService, MetadataSharingResolver],
})
export class MetadataShareModule {}
