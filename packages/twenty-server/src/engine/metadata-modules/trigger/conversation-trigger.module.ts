import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { ConnectedAccountMetadataModule } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.module';
import { StandardEventAccessModule } from 'src/engine/metadata-modules/event-metadata/standard-event-access.module';
import { FollowableAppEventService } from 'src/engine/metadata-modules/trigger/services/followable-app-event.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { ConversationTriggerService } from 'src/engine/metadata-modules/trigger/services/conversation-trigger.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    ConnectedAccountMetadataModule,
    PermissionsModule,
    StandardEventAccessModule,
    WorkspaceCacheModule,
    WorkspaceMigrationModule,
  ],
  providers: [ConversationTriggerService, FollowableAppEventService],
  exports: [ConversationTriggerService, FollowableAppEventService],
})
export class ConversationTriggerModule {}
