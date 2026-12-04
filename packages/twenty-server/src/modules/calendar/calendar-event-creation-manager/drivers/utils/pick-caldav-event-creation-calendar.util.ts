import { type DAVCalendar } from 'tsdav';
import { isPlainObject } from 'twenty-shared/utils';

import { CALDAV_EVENT_CREATION_PRIVILEGES } from 'src/modules/calendar/calendar-event-creation-manager/drivers/constants/caldav-event-creation-privileges.constant';

export const pickCalDavEventCreationCalendar = (
  calendars: DAVCalendar[],
): DAVCalendar | undefined => {
  const calendarGrantingEventCreation = calendars.find((calendar) => {
    const privilegeSet = calendar.projectedProps?.currentUserPrivilegeSet;

    if (!isPlainObject(privilegeSet)) {
      return false;
    }

    return [privilegeSet.privilege]
      .flat()
      .filter(isPlainObject)
      .flatMap(Object.keys)
      .some((privilege) =>
        CALDAV_EVENT_CREATION_PRIVILEGES.includes(privilege),
      );
  });

  return calendarGrantingEventCreation ?? calendars[0];
};
