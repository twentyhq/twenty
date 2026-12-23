import { Module } from '@nestjs/common';

import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { CalendarEventCreationManagerModule } from 'src/modules/calendar/calendar-event-creation-manager/calendar-event-creation-manager.module';
import { CreateCalendarEventResolver } from 'src/modules/calendar/calendar-event-creation-manager/resolvers/create-calendar-event.resolver';

@Module({
  imports: [CalendarEventCreationManagerModule, PermissionsModule],
  providers: [CreateCalendarEventResolver],
})
export class CreateCalendarEventModule {}
