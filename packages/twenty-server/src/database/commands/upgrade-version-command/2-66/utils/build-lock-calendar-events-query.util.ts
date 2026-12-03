export const buildLockCalendarEventsQuery = (
  schemaName: string,
): string => `SELECT calendar_event."id"
FROM "${schemaName}"."calendarEvent" calendar_event
WHERE calendar_event."id" = ANY($1::uuid[])
  AND calendar_event."deletedAt" IS NULL
ORDER BY calendar_event."id"
FOR UPDATE`;
