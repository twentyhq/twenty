import { Module } from '@nestjs/common';

import { MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { DataloaderModule } from 'src/engine/dataloaders/dataloader.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { ObjectPermissionModule } from 'src/engine/metadata-modules/object-permission/object-permission.module';
import { RolePermissionFlagModule } from 'src/engine/metadata-modules/role-permission-flag/role-permission-flag.module';
import { RoleModule } from 'src/engine/metadata-modules/role/role.module';
import { CheckRecordAccessTool } from 'src/engine/metadata-modules/role/tools/check-record-access.tool';
import { AssignRoleToWorkspaceMemberTool } from 'src/engine/metadata-modules/role/tools/assign-role-to-workspace-member.tool';
import { CreateRoleTool } from 'src/engine/metadata-modules/role/tools/create-role.tool';
import { DeleteRoleTool } from 'src/engine/metadata-modules/role/tools/delete-role.tool';
import { ListRolesTool } from 'src/engine/metadata-modules/role/tools/list-roles.tool';
import { UpdateRoleTool } from 'src/engine/metadata-modules/role/tools/update-role.tool';
import { UpsertFieldPermissionsTool } from 'src/engine/metadata-modules/role/tools/upsert-field-permissions.tool';
import { UpsertObjectPermissionsTool } from 'src/engine/metadata-modules/role/tools/upsert-object-permissions.tool';
import { UpsertPermissionFlagsTool } from 'src/engine/metadata-modules/role/tools/upsert-permission-flags.tool';
import { UpsertRowLevelPermissionRulesTool } from 'src/engine/metadata-modules/role/tools/upsert-row-level-permission-rules.tool';
import { RowLevelPermissionModule } from 'src/engine/metadata-modules/row-level-permission-predicate/row-level-permission.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RoleAssignmentModule } from 'src/engine/permissions/role-assignment/role-assignment.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    RoleModule,
    RoleAssignmentModule,
    ObjectPermissionModule,
    RolePermissionFlagModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    RowLevelPermissionModule,
    ApplicationModule,
    PermissionsModule,
    DataloaderModule,
    WorkspaceCacheModule,
  ],
  providers: [
    MetadataReferenceResolverService,
    ListRolesTool,
    CreateRoleTool,
    UpdateRoleTool,
    DeleteRoleTool,
    AssignRoleToWorkspaceMemberTool,
    UpsertObjectPermissionsTool,
    UpsertFieldPermissionsTool,
    UpsertPermissionFlagsTool,
    UpsertRowLevelPermissionRulesTool,
    CheckRecordAccessTool,
  ],
})
export class RoleToolsModule {}
