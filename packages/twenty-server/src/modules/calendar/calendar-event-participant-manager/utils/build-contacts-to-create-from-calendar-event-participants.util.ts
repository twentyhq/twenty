import { isNonEmptyString } from '@sniptt/guards';
import { type CalendarChannelContactAutoCreationPolicy } from 'twenty-shared/types';

import { shouldCreateContactsFromCalendarEvent } from 'src/modules/calendar/calendar-event-participant-manager/utils/should-create-contacts-from-calendar-event.util';
import { type CreateCompanyAndContactJobData } from 'src/modules/contact-creation-manager/jobs/create-company-and-contact.job';

export const buildContactsToCreateFromCalendarEventParticipants = ({
  participants,
  resourceHandles,
  contactAutoCreationPolicy,
  calendarEventIdsOrganizedByChannel,
}: {
  participants: {
    calendarEventId: string;
    handle: string | null;
    displayName: string | null;
  }[];
  resourceHandles: string[];
  contactAutoCreationPolicy: CalendarChannelContactAutoCreationPolicy;
  calendarEventIdsOrganizedByChannel: Set<string>;
}): CreateCompanyAndContactJobData['contactsToCreate'] =>
  participants.flatMap(({ calendarEventId, handle, displayName }) => {
    if (!isNonEmptyString(handle) || resourceHandles.includes(handle)) {
      return [];
    }

    if (
      !shouldCreateContactsFromCalendarEvent({
        contactAutoCreationPolicy,
        isCalendarEventOrganizedByChannel:
          calendarEventIdsOrganizedByChannel.has(calendarEventId),
      })
    ) {
      return [];
    }

    return [{ handle, displayName: displayName ?? handle }];
  });
