import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FileUrlModule } from 'src/engine/core-modules/file/file-url/file-url.module';
import { TimelineCalendarEventResolver } from 'src/engine/core-modules/calendar/timeline-calendar-event.resolver';
import { TimelineCalendarEventService } from 'src/engine/core-modules/calendar/timeline-calendar-event.service';
import { RelatedPersonIdsModule } from 'src/engine/core-modules/related-person-ids/related-person-ids.module';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { TargetModule } from 'src/engine/core-modules/target/target.module';
import { TimelineReadModule } from 'src/engine/core-modules/timeline-read/timeline-read.module';

@Module({
  imports: [
    FileUrlModule,
    TimelineReadModule,
    RelatedPersonIdsModule,
    TargetModule,
    TypeOrmModule.forFeature([CalendarChannelEntity]),
  ],
  exports: [],
  providers: [TimelineCalendarEventResolver, TimelineCalendarEventService],
})
export class TimelineCalendarEventModule {}
