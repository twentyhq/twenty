import { Module } from '@nestjs/common';

import { LogicFunctionPermissionService } from 'src/engine/core-modules/logic-function/logic-function-permission/logic-function-permission.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [PermissionsModule, WorkspaceCacheModule],
  providers: [LogicFunctionPermissionService],
  exports: [LogicFunctionPermissionService],
})
export class LogicFunctionPermissionModule {}
