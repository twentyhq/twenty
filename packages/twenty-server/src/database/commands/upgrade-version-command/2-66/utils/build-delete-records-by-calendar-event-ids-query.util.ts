export const buildDeleteRecordsByCalendarEventIdsQuery = ({
  schemaName,
  tableName,
  calendarEventIdColumnName,
}: {
  schemaName: string;
  tableName: string;
  calendarEventIdColumnName: string;
}): string => `DELETE FROM "${schemaName}"."${tableName}"
WHERE "${calendarEventIdColumnName}" = ANY($1::uuid[])`;
