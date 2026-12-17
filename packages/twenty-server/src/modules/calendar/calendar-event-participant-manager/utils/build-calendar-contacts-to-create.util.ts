import { CalendarChannelContactAutoCreationPolicy } from 'twenty-shared/types';
import { assertUnreachable } from 'twenty-shared/utils';

import { type CreateCompanyAndContactJobData } from 'src/modules/contact-creation-manager/jobs/create-company-and-contact.job';

const isPolicyMatchingCalendarEvent = ({
  contactAutoCreationPolicy,
  isOrganizedByChannel,
}: {
  contactAutoCreationPolicy: CalendarChannelContactAutoCreationPolicy;
  isOrganizedByChannel: boolean;
}): boolean => {
  switch (contactAutoCreationPolicy) {
    case CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT_AND_ORGANIZER:
      return true;
    case CalendarChannelContactAutoCreationPolicy.AS_ORGANIZER:
      return isOrganizedByChannel;
    case CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT:
      return !isOrganizedByChannel;
    case CalendarChannelContactAutoCreationPolicy.NONE:
      return false;
    default:
      return assertUnreachable(contactAutoCreationPolicy);
  }
};

export const buildCalendarContactsToCreate = ({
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
        isPolicyMatchingCalendarEvent({
          contactAutoCreationPolicy,
          isOrganizedByChannel: calendarEventIdsOrganizedByChannel.has(
            participant.calendarEventId,
          ),
        }),
    )
    .map((participant) => ({
      handle: participant.handle ?? '',
      displayName: participant.displayName ?? participant.handle ?? '',
    }));
