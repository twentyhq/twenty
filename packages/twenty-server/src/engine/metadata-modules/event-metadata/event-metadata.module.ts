import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { LogicFunctionTriggerModule } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-trigger.module';
import { AiAgentTriggerModule } from 'src/engine/metadata-modules/ai/ai-agent-trigger/ai-agent-trigger.module';
import { EventMetadataResolver } from 'src/engine/metadata-modules/event-metadata/resolvers/event-metadata.resolver';
import { ApplicationEventsResolver } from 'src/engine/metadata-modules/event-metadata/resolvers/application-events.resolver';
import { ApplicationEventEmitterService } from 'src/engine/metadata-modules/event-metadata/services/application-event-emitter.service';
import { AutomatedTriggerModule } from 'src/modules/workflow/workflow-trigger/automated-trigger/automated-trigger.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConnectedAccountEntity]),
    WorkspaceCacheModule,
    LogicFunctionTriggerModule,
    AiAgentTriggerModule,
    AutomatedTriggerModule,
  ],
  providers: [
    ApplicationEventsResolver,
    EventMetadataResolver,
    ApplicationEventEmitterService,
  ],
})
export class EventMetadataModule {}
