import { Module } from '@nestjs/common';

import { ApplicationLookupModule } from 'src/engine/core-modules/application/application-lookup/application-lookup.module';
import { ApplicationRegistrationLookupModule } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { AiAgentModule } from 'src/engine/metadata-modules/ai/ai-agent/ai-agent.module';
import { EventTriggerAccessModule } from 'src/engine/metadata-modules/event-metadata/event-trigger-access.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { ConversationTriggerModule } from 'src/engine/metadata-modules/trigger/conversation-trigger.module';
import { TriggerTargetAccessService } from 'src/engine/metadata-modules/trigger/services/trigger-target-access.service';
import { TriggerService } from 'src/engine/metadata-modules/trigger/services/trigger.service';
import { TriggerResolver } from 'src/engine/metadata-modules/trigger/trigger.resolver';
import { ItemAccessModule } from 'src/engine/permissions/metadata-permissions/item-access.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    AiAgentModule,
    ApplicationLookupModule,
    ApplicationModule,
    ApplicationRegistrationLookupModule,
    ConversationTriggerModule,
    EventTriggerAccessModule,
    ItemAccessModule,
    PermissionsModule,
    WorkspaceCacheModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    WorkspaceMigrationModule,
  ],
  providers: [TriggerService, TriggerTargetAccessService, TriggerResolver],
  exports: [TriggerService],
})
export class TriggerModule {}
