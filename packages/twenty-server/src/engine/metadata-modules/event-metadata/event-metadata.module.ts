import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TriggerModule } from 'src/engine/core-modules/trigger/trigger.module';
import { EventMetadataResolver } from 'src/engine/metadata-modules/event-metadata/resolvers/event-metadata.resolver';
import { ApplicationEventsResolver } from 'src/engine/metadata-modules/event-metadata/resolvers/application-events.resolver';
import { ApplicationEventEmitterService } from 'src/engine/metadata-modules/event-metadata/services/application-event-emitter.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConnectedAccountEntity]),
    WorkspaceCacheModule,
    TriggerModule,
  ],
  providers: [
    ApplicationEventsResolver,
    EventMetadataResolver,
    ApplicationEventEmitterService,
  ],
})
export class EventMetadataModule {}
