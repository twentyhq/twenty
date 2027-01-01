/* @license Enterprise */

import { Module } from '@nestjs/common';

import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { AccessGroupReadModule } from 'src/engine/permissions/internal/access-group/access-group-read.module';
import { PermissionsMetadataMapsService } from 'src/engine/permissions/internal/combine/services/permissions-metadata-maps.service';
import { RecordAccessService } from 'src/engine/permissions/internal/record-access/services/record-access.service';
import { RecordPermissionRepositoryModule } from 'src/engine/permissions/internal/record-permission-repository/record-permission-repository.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    AccessGroupReadModule,
    MetricsModule,
    RecordPermissionRepositoryModule,
    WorkspaceCacheModule,
  ],
  providers: [PermissionsMetadataMapsService, RecordAccessService],
  exports: [PermissionsMetadataMapsService, RecordAccessService],
})
export class RecordAccessModule {}
