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
  participants
    .filter(
      (participant) =>
        !resourceHandles.includes(participant.handle ?? '') &&
        shouldCreateContactsFromCalendarEvent({
          contactAutoCreationPolicy,
          isCalendarEventOrganizedByChannel:
            calendarEventIdsOrganizedByChannel.has(participant.calendarEventId),
        }),
    )
    .map((participant) => ({
      handle: participant.handle ?? '',
      displayName: participant.displayName ?? participant.handle ?? '',
    }));
