/* @license Enterprise */

import { Module } from '@nestjs/common';

import { AccessGroupComputationModule } from 'src/engine/permissions/internal/access-group/access-group-computation.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { PrivateRecordWriteService } from 'src/engine/permissions/private-record/services/private-record-write.service';
import { RecordPermissionRepositoryModule } from 'src/engine/permissions/internal/record-permission-repository/record-permission-repository.module';
import { PrivateRecordResolver } from 'src/engine/permissions/internal/private-record/resolvers/private-record.resolver';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    RecordPermissionRepositoryModule,
    AccessGroupComputationModule,
    PermissionsModule,
    RecordShareModule,
  ],
  providers: [PrivateRecordWriteService, PrivateRecordResolver],
  exports: [PrivateRecordWriteService],
})
export class PrivateRecordModule {}
