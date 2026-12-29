/* @license Enterprise */

import { Module } from '@nestjs/common';

import { ApplicationGrantRoleLookupModule } from 'src/engine/core-modules/application/application-grant-role-lookup/application-grant-role-lookup.module';
import { RecordPermissionRepositoryModule } from 'src/engine/permissions/internal/record-permission-repository/record-permission-repository.module';
import { RecordAccessModule } from 'src/engine/permissions/internal/record-access/record-access.module';
import { RecordSharingResolver } from 'src/engine/permissions/internal/record-share/resolvers/record-sharing.resolver';
import { RecordSharePrincipalService } from 'src/engine/permissions/internal/record-share/services/record-share-principal.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RecordSharingChangeService } from 'src/engine/permissions/internal/record-share/services/record-sharing-change.service';
import { RecordSharingReadService } from 'src/engine/permissions/internal/record-share/services/record-sharing-read.service';
import { RecordSharingWriteService } from 'src/engine/permissions/record-share/services/record-sharing-write.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    RecordAccessModule,
    RecordPermissionRepositoryModule,
    PermissionsModule,
    ApplicationGrantRoleLookupModule,
  ],
  providers: [
    RecordSharePrincipalService,
    RecordSharingChangeService,
    RecordSharingReadService,
    RecordSharingWriteService,
    RecordSharingResolver,
  ],
  exports: [
    RecordSharingChangeService,
    RecordSharingReadService,
    RecordSharingWriteService,
  ],
})
export class RecordShareModule {}
