import { Module } from '@nestjs/common';

import { EventTriggerAccessService } from 'src/engine/metadata-modules/event-metadata/services/event-trigger-access.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [PermissionsModule],
  providers: [EventTriggerAccessService],
  exports: [EventTriggerAccessService],
})
export class EventTriggerAccessModule {}
