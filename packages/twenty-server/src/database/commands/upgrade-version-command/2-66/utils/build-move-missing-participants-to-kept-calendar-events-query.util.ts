export const buildMoveMissingParticipantsToKeptCalendarEventsQuery = (
  schemaName: string,
): string => `UPDATE "${schemaName}"."calendarEventParticipant" participant
SET "calendarEventId" = missing_participant."keeperId", "updatedAt" = NOW()
FROM (
  SELECT DISTINCT ON (pair."keeperId", COALESCE(participant."handle", ''))
    participant."id",
    pair."keeperId"
  FROM unnest($1::uuid[], $2::uuid[]) AS pair("duplicateId", "keeperId")
  INNER JOIN "${schemaName}"."calendarEventParticipant" participant
    ON participant."calendarEventId" = pair."duplicateId"
  WHERE participant."calendarEventId" = ANY($1::uuid[])
    AND participant."deletedAt" IS NULL
    AND NOT EXISTS (
      SELECT 1
      FROM "${schemaName}"."calendarEventParticipant" kept_participant
      WHERE kept_participant."calendarEventId" = pair."keeperId"
        AND kept_participant."calendarEventId" = ANY($2::uuid[])
        AND kept_participant."deletedAt" IS NULL
        AND COALESCE(kept_participant."handle", '') = COALESCE(participant."handle", '')
    )
  ORDER BY pair."keeperId", COALESCE(participant."handle", ''), participant."id"
) missing_participant
WHERE participant."id" = missing_participant."id"
RETURNING participant."id"`;
