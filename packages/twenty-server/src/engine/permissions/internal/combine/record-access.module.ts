import { Module } from '@nestjs/common';

import { PermissionsMetadataMapsService } from 'src/engine/permissions/internal/combine/services/permissions-metadata-maps.service';
import { RecordAccessService } from 'src/engine/permissions/internal/combine/services/record-access.service';
import { RecordPermissionRepositoryModule } from 'src/engine/permissions/internal/record-permission-repository/record-permission-repository.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [RecordPermissionRepositoryModule, WorkspaceCacheModule],
  providers: [PermissionsMetadataMapsService, RecordAccessService],
  exports: [PermissionsMetadataMapsService, RecordAccessService],
})
export class RecordAccessModule {}
