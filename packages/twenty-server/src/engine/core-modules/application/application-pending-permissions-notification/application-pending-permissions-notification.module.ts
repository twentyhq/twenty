import { Module } from '@nestjs/common';

import { ApplicationGrantRoleModule } from 'src/engine/core-modules/application/application-grant-role/application-grant-role.module';
import { ApplicationPendingPermissionsNotificationListener } from 'src/engine/core-modules/application/application-pending-permissions-notification/application-pending-permissions-notification.listener';
import { ApplicationPendingPermissionsNotificationService } from 'src/engine/core-modules/application/application-pending-permissions-notification/application-pending-permissions-notification.service';
import { AgentChatThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-thread.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    ApplicationGrantRoleModule,
    AgentChatThreadModule,
    PermissionsModule,
    WorkspaceCacheModule,
  ],
  providers: [
    ApplicationPendingPermissionsNotificationService,
    ApplicationPendingPermissionsNotificationListener,
  ],
})
export class ApplicationPendingPermissionsNotificationModule {}
