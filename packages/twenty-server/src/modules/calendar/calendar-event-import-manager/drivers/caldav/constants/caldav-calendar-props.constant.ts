import { DAVNamespaceShort } from 'tsdav';

// Passing props to fetchCalendars replaces tsdav's defaults, so they are
// repeated here alongside current-user-privilege-set.
export const CALDAV_CALENDAR_PROPS = {
  [`${DAVNamespaceShort.CALDAV}:calendar-description`]: {},
  [`${DAVNamespaceShort.CALDAV}:calendar-timezone`]: {},
  [`${DAVNamespaceShort.DAV}:displayname`]: {},
  [`${DAVNamespaceShort.CALDAV_APPLE}:calendar-color`]: {},
  [`${DAVNamespaceShort.CALENDAR_SERVER}:getctag`]: {},
  [`${DAVNamespaceShort.DAV}:resourcetype`]: {},
  [`${DAVNamespaceShort.CALDAV}:supported-calendar-component-set`]: {},
  [`${DAVNamespaceShort.DAV}:sync-token`]: {},
  [`${DAVNamespaceShort.DAV}:current-user-privilege-set`]: {},
};
