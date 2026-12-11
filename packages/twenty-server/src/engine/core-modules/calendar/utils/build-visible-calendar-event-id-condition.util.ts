import { type FindOperator, Raw } from 'typeorm';

// TODO(@charlesBochet): remove once timeline reads go through record-level permissions, which already hide these records
export const buildVisibleCalendarEventIdCondition = ({
  schemaName,
  hiddenCalendarChannelIds,
}: {
  schemaName: string;
  hiddenCalendarChannelIds: string[];
}): FindOperator<string> =>
  Raw(
    (calendarEventIdAlias) => `(
      NOT EXISTS (
        SELECT 1
        FROM "${schemaName}"."calendarChannelEventAssociation" "hiddenAssociation"
        WHERE "hiddenAssociation"."calendarEventId" = ${calendarEventIdAlias}
          AND "hiddenAssociation"."deletedAt" IS NULL
          AND "hiddenAssociation"."calendarChannelId" IN (:...hiddenCalendarChannelIds)
      )
      OR EXISTS (
        SELECT 1
        FROM "${schemaName}"."calendarChannelEventAssociation" "sharedAssociation"
        WHERE "sharedAssociation"."calendarEventId" = ${calendarEventIdAlias}
          AND "sharedAssociation"."deletedAt" IS NULL
          AND "sharedAssociation"."calendarChannelId" NOT IN (:...hiddenCalendarChannelIds)
      )
    )`,
    { hiddenCalendarChannelIds },
  );
