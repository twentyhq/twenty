import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AccessGroupPropagationProgressReadService } from 'src/engine/permissions/access-group-propagation-progress-read.service';
import { AccessGroupReadModule } from 'src/engine/permissions/internal/access-group/access-group-read.module';
import { AccessGroupComputationModule } from 'src/engine/permissions/internal/access-group/access-group-computation.module';
import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { ApplicationGrantRoleLookupModule } from 'src/engine/core-modules/application/application-grant-role-lookup/application-grant-role-lookup.module';
import { PermissionsMetadataMapsService } from 'src/engine/permissions/internal/combine/services/permissions-metadata-maps.service';
import { RecordEventPermissionsReadService } from 'src/engine/permissions/record-event-permissions-read.service';
import { RecordAccessGroupWriteService } from 'src/engine/permissions/record-access-group-write.service';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { RecordValuePermissionsReadService } from 'src/engine/permissions/record-value-permissions-read.service';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { UserWorkspacePermissionsReadService } from 'src/engine/permissions/user-workspace-permissions-read.service';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RoleTargetEntity } from 'src/engine/metadata-modules/role-target/role-target.entity';
import { RecordPermissionRepositoryModule } from 'src/engine/permissions/internal/record-permission-repository/record-permission-repository.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { PermissionsMetricsModule } from 'src/engine/permissions/internal/metrics/permissions-metrics.module';

@Module({
  imports: [
    AccessGroupComputationModule,
    AccessGroupReadModule,
    ApplicationGrantRoleLookupModule,
    CoreEntityCacheModule,
    MetricsModule,
    PermissionsMetricsModule,
    TypeOrmModule.forFeature([RoleTargetEntity]),
    WorkspaceCacheModule,
    RecordPermissionRepositoryModule,
  ],
  providers: [
    AccessGroupPropagationProgressReadService,
    SettingPermissionsService,
    ApplicationAccessService,
    RecordValuePermissionsReadService,
    PermissionsMetadataMapsService,
    PrincipalPermissionsReadService,
    RecordAccessGroupWriteService,
    RecordEventPermissionsReadService,
    RecordFieldPermissionsReadService,
    RecordPermissionsReadService,
    RolePermissionsService,
    UserWorkspacePermissionsReadService,
    provideWorkspaceScopedRepository(RoleTargetEntity),
  ],
  exports: [
    AccessGroupPropagationProgressReadService,
    ApplicationAccessService,
    PrincipalPermissionsReadService,
    RecordAccessGroupWriteService,
    RecordEventPermissionsReadService,
    RecordFieldPermissionsReadService,
    RecordPermissionsReadService,
    RolePermissionsService,
    SettingPermissionsService,
    RecordValuePermissionsReadService,
    UserWorkspacePermissionsReadService,
  ],
})
export class PermissionsModule {}
