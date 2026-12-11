import { Module } from '@nestjs/common';

import { TimelineReadService } from 'src/engine/core-modules/timeline-read/services/timeline-read.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [PermissionsModule],
  providers: [TimelineReadService],
  exports: [TimelineReadService],
})
export class TimelineReadModule {}
