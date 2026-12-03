export const buildMoveRecordsToKeptCalendarEventsQuery = ({
  schemaName,
  tableName,
}: {
  schemaName: string;
  tableName: string;
}): string => `UPDATE "${schemaName}"."${tableName}" record
SET "calendarEventId" = pair."keeperId", "updatedAt" = NOW()
FROM unnest($1::uuid[], $2::uuid[]) AS pair("duplicateId", "keeperId")
WHERE record."calendarEventId" = pair."duplicateId"
  AND record."calendarEventId" = ANY($1::uuid[])
RETURNING record."id"`;
