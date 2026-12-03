export const buildMoveMissingTargetsToKeptCalendarEventsQuery = (
  schemaName: string,
): string => `UPDATE "${schemaName}"."calendarEventTarget" target
SET "calendarEventId" = missing_target."keeperId", "updatedAt" = NOW()
FROM (
  SELECT DISTINCT ON (
    pair."keeperId",
    target."targetPersonId",
    target."targetCompanyId",
    target."targetOpportunityId"
  )
    target."id",
    pair."keeperId"
  FROM unnest($1::uuid[], $2::uuid[]) AS pair("duplicateId", "keeperId")
  INNER JOIN "${schemaName}"."calendarEventTarget" target
    ON target."calendarEventId" = pair."duplicateId"
  WHERE target."calendarEventId" = ANY($1::uuid[])
    AND target."deletedAt" IS NULL
    AND NOT EXISTS (
      SELECT 1
      FROM "${schemaName}"."calendarEventTarget" kept_target
      WHERE kept_target."calendarEventId" = pair."keeperId"
        AND kept_target."calendarEventId" = ANY($2::uuid[])
        AND kept_target."deletedAt" IS NULL
        AND kept_target."targetPersonId" IS NOT DISTINCT FROM target."targetPersonId"
        AND kept_target."targetCompanyId" IS NOT DISTINCT FROM target."targetCompanyId"
        AND kept_target."targetOpportunityId" IS NOT DISTINCT FROM target."targetOpportunityId"
    )
  ORDER BY
    pair."keeperId",
    target."targetPersonId",
    target."targetCompanyId",
    target."targetOpportunityId",
    target."id"
) missing_target
WHERE target."id" = missing_target."id"
RETURNING target."id"`;
