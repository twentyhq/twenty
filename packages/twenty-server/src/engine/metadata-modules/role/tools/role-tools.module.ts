import { Module } from '@nestjs/common';

import { DataloaderModule } from 'src/engine/dataloaders/dataloader.module';
import { RoleModule } from 'src/engine/metadata-modules/role/role.module';
import { AssignRoleToWorkspaceMemberTool } from 'src/engine/metadata-modules/role/tools/assign-role-to-workspace-member.tool';
import { CheckRecordAccessTool } from 'src/engine/metadata-modules/role/tools/check-record-access.tool';
import { DeleteRoleTool } from 'src/engine/metadata-modules/role/tools/delete-role.tool';
import { ListRolesTool } from 'src/engine/metadata-modules/role/tools/list-roles.tool';
import { SaveRoleTool } from 'src/engine/metadata-modules/role/tools/save-role.tool';
import { RoleToolDocumentService } from 'src/engine/metadata-modules/role/tools/services/role-tool-document.service';
import { RowLevelPermissionModule } from 'src/engine/metadata-modules/row-level-permission-predicate/row-level-permission.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RoleAssignmentModule } from 'src/engine/permissions/role-assignment/role-assignment.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    RoleModule,
    RoleAssignmentModule,
    RowLevelPermissionModule,
    PermissionsModule,
    DataloaderModule,
    WorkspaceCacheModule,
  ],
  providers: [
    RoleToolDocumentService,
    ListRolesTool,
    SaveRoleTool,
    DeleteRoleTool,
    AssignRoleToWorkspaceMemberTool,
    CheckRecordAccessTool,
  ],
})
export class RoleToolsModule {}
