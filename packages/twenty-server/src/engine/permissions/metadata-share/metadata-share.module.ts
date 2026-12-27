/* @license Enterprise */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MetadataShareEntity } from 'src/engine/core-modules/metadata-share/metadata-share.entity';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceFlatMetadataShareMapCacheModule } from 'src/engine/permissions/metadata-share/workspace-flat-metadata-share-map-cache.module';
import { MetadataSharingResolver } from 'src/engine/permissions/internal/metadata-share/resolvers/metadata-sharing.resolver';
import { MetadataSharingService } from 'src/engine/permissions/internal/metadata-share/services/metadata-sharing.service';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([MetadataShareEntity, UserWorkspaceEntity]),
    WorkspaceCacheModule,
    WorkspaceFlatMetadataShareMapCacheModule,
  ],
  providers: [
    MetadataSharingService,
    MetadataSharingResolver,
    provideWorkspaceScopedRepository(MetadataShareEntity),
    provideWorkspaceScopedRepository(UserWorkspaceEntity),
  ],
})
export class MetadataShareModule {}
