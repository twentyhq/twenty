import { Module } from '@nestjs/common';

import { ApplicationRepeatedEventRecorderService } from 'src/engine/core-modules/event-logs/emit/application-repeated-event-recorder.service';
import { EventLogEmitterService } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.service';
import { StandardEventTriggerEnqueuerService } from 'src/engine/core-modules/event-logs/emit/standard-event-trigger-enqueuer.service';
import { EventLogIngestionModule } from 'src/engine/core-modules/event-logs/ingest/event-log-ingestion.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [EventLogIngestionModule, WorkspaceCacheModule],
  providers: [
    EventLogEmitterService,
    ApplicationRepeatedEventRecorderService,
    StandardEventTriggerEnqueuerService,
  ],
  exports: [EventLogEmitterService, ApplicationRepeatedEventRecorderService],
})
export class EventLogEmitterModule {}
