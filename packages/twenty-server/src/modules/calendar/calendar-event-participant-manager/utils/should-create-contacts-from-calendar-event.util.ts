import { CalendarChannelContactAutoCreationPolicy } from 'twenty-shared/types';
import { assertUnreachable } from 'twenty-shared/utils';

export const shouldCreateContactsFromCalendarEvent = ({
  contactAutoCreationPolicy,
  isCalendarEventOrganizedByChannel,
}: {
  contactAutoCreationPolicy: CalendarChannelContactAutoCreationPolicy;
  isCalendarEventOrganizedByChannel: boolean;
}): boolean => {
  switch (contactAutoCreationPolicy) {
    case CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT_AND_ORGANIZER:
      return true;
    case CalendarChannelContactAutoCreationPolicy.AS_ORGANIZER:
      return isCalendarEventOrganizedByChannel;
    case CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT:
      return !isCalendarEventOrganizedByChannel;
    case CalendarChannelContactAutoCreationPolicy.NONE:
      return false;
    default:
      return assertUnreachable(contactAutoCreationPolicy);
  }
};
