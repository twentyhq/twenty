import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { ConversationTriggerService } from 'src/engine/metadata-modules/trigger/services/conversation-trigger.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [ApplicationModule, WorkspaceCacheModule, WorkspaceMigrationModule],
  providers: [ConversationTriggerService],
  exports: [ConversationTriggerService],
})
export class ConversationTriggerModule {}
