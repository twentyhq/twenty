import { Module } from '@nestjs/common';

import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { TimelineActivityReadCustomPermissionHandlerService } from 'src/engine/permissions/record-read-custom-permissions/handlers/timeline-activity/timeline-activity-read-custom-permission-handler.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [PermissionsModule, WorkspaceCacheModule],
  providers: [TimelineActivityReadCustomPermissionHandlerService],
})
export class RecordReadCustomPermissionHandlersModule {}
