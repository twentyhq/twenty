import { isObject } from '@sniptt/guards';
import { type DAVCalendar } from 'tsdav';
import { isDefined } from 'twenty-shared/utils';

import { CALDAV_CREATE_GRANTING_PRIVILEGES } from 'src/modules/calendar/calendar-event-creation-manager/drivers/constants/caldav-create-granting-privileges.constant';

// Servers that omit current-user-privilege-set are assumed writable, so they
// keep working; the PUT status check catches the rest.
export const isWritableCalDavCalendar = (
  calendar: Pick<DAVCalendar, 'projectedProps'>,
): boolean => {
  const privilegeSet = calendar.projectedProps?.currentUserPrivilegeSet;

  if (!isObject(privilegeSet) || !('privilege' in privilegeSet)) {
    return true;
  }

  const privileges = [privilegeSet.privilege]
    .flat()
    .filter(isDefined)
    .flatMap((privilege) =>
      isObject(privilege) ? Object.keys(privilege) : [],
    );

  return privileges.some((privilege) =>
    CALDAV_CREATE_GRANTING_PRIVILEGES.includes(privilege),
  );
};
